<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ShippingLabel;
use App\Models\StoreSetting;
use Dompdf\Dompdf;
use Dompdf\Options;

class ShippingLabelService
{
    public function __construct(
        private readonly BarcodeSvgService $barcodeSvg
    ) {}

    public function resolveOrCreateLabelCode(Order $order, ?ShippingLabel $existing = null): string
    {
        if ($existing && $existing->label_code) {
            return (string) $existing->label_code;
        }

        return 'V2LBL-'.strtoupper((string) $order->order_number);
    }

    /**
     * @return array<string, mixed>
     */
    public function buildLabelData(Order $order, ?ShippingLabel $label = null): array
    {
        $order->loadMissing(['items.product.category', 'user']);

        $storeSetting = StoreSetting::query()->where('key', 'default')->first();
        $address = is_array($order->delivery_address_snapshot) ? $order->delivery_address_snapshot : [];

        $customerName = (string) ($address['fullName'] ?? $address['full_name'] ?? $order->user?->name ?? 'Customer');
        $customerPhone = (string) ($address['mobileNumber'] ?? $address['mobile_number'] ?? $order->user?->mobile_number ?? '');

        $line1Parts = array_filter([
            $address['houseFlat'] ?? $address['house_flat'] ?? null,
            $address['street'] ?? null,
            $address['area'] ?? null,
        ]);
        $fullAddress = implode(', ', array_map('strval', $line1Parts));
        $city = (string) ($address['city'] ?? '');
        $state = (string) ($address['state'] ?? '');
        $pinCode = (string) ($address['pinCode'] ?? $address['pin_code'] ?? '');
        $landmark = (string) ($address['landmark'] ?? '');

        $estimatedDays = (int) config('store.estimated_delivery_days', 7);
        $estimatedDate = $order->estimated_delivery_date
            ?? $order->created_at?->copy()->addDays($estimatedDays);

        $labelCode = $this->resolveOrCreateLabelCode($order, $label);
        $invoiceNumber = $label?->invoice_number ?: 'INV-'.strtoupper((string) $order->order_number);
        $qrPayload = 'https://v2-boutique.vercel.app/admin/shipping-labels?scan='.urlencode($labelCode);

        $barcodeSvg = $this->barcodeSvg->generateCode128Svg($labelCode, 44);
        $barcodeDataUri = 'data:image/svg+xml;base64,'.base64_encode($barcodeSvg);
        $qrDataUri = $this->barcodeSvg->generateQrDataUri($qrPayload);

        $items = $order->items->map(function (OrderItem $item) {
            return [
                'productId' => (string) $item->product_id,
                'sku' => strtoupper(substr((string) $item->product_id, -8)),
                'name' => (string) $item->product_name_snapshot,
                'category' => (string) ($item->product?->category?->name ?? 'Boutique'),
                'size' => (string) ($item->selected_size ?: 'Std'),
                'colour' => (string) ($item->selected_colour ?: 'Default'),
                'quantity' => (int) $item->quantity,
                'sellingPrice' => (float) $item->unit_price,
                'lineTotal' => (float) $item->line_total,
            ];
        })->values()->all();

        $totalQuantity = array_sum(array_column($items, 'quantity'));
        $grossAmount = (float) $order->subtotal;
        $discount = (float) ($order->discount ?? 0);
        $deliveryCharge = (float) ($order->delivery_charge ?? 0);
        $otherCharges = 0.0;
        $finalTotal = (float) $order->total_amount;

        $sellerName = (string) config('store.seller_name', 'Renuga');
        $sellerAddress = (string) config('store.seller_address', 'V2 BOUTIQUE Studio, Chennai, Tamil Nadu, India');
        $sellerContact = trim((string) ($storeSetting?->contact_phone ?: config('store.seller_phone', '7306117078')));

        return [
            'brandName' => 'V2 BOUTIQUE',
            'seller' => [
                'name' => $sellerName,
                'businessAddress' => $sellerAddress,
                'contactNumber' => $sellerContact,
            ],
            'order' => [
                'id' => (string) $order->id,
                'orderNumber' => (string) $order->order_number,
                'orderDate' => $order->created_at?->toIso8601String(),
                'orderDateFormatted' => $order->created_at?->timezone('Asia/Kolkata')->format('d M Y') ?? '—',
                'estimatedDeliveryDate' => $estimatedDate?->toIso8601String(),
                'estimatedDeliveryFormatted' => $estimatedDate?->timezone('Asia/Kolkata')->format('d M Y') ?? '—',
                'orderStatus' => strtolower((string) $order->order_status),
                'paymentMethod' => strtoupper((string) $order->payment_method),
                'paymentStatus' => strtoupper((string) $order->payment_status),
            ],
            'label' => [
                'hasLabel' => $label !== null,
                'labelCode' => $labelCode,
                'invoiceNumber' => $invoiceNumber,
                'generatedCount' => (int) ($label?->generated_count ?? 0),
                'lastGeneratedAt' => $label?->last_generated_at?->toIso8601String(),
                'barcodeDataUri' => $barcodeDataUri,
                'qrDataUri' => $qrDataUri,
            ],
            'customer' => [
                'name' => $customerName,
                'phone' => $customerPhone,
                'address' => $fullAddress,
                'city' => $city,
                'state' => $state,
                'pinCode' => $pinCode,
                'landmark' => $landmark,
            ],
            'items' => $items,
            'invoice' => [
                'totalQuantity' => $totalQuantity,
                'grossAmount' => $grossAmount,
                'discount' => $discount,
                'deliveryCharge' => $deliveryCharge,
                'otherCharges' => $otherCharges,
                'finalTotal' => $finalTotal,
            ],
        ];
    }

    public function renderLabelHtml(array $data): string
    {
        $logoPath = resource_path('assets/v2-logo.png');
        $logoDataUri = '';
        if (is_file($logoPath)) {
            $rawLogo = file_get_contents($logoPath);
            if ($rawLogo !== false) {
                $logoDataUri = 'data:image/png;base64,'.base64_encode($rawLogo);
            }
        }

        $e = static fn (mixed $v): string => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
        $inr = static fn (float $amt): string => '&#8377;'.number_format($amt, $amt == floor($amt) ? 0 : 2);

        $order = $data['order'];
        $label = $data['label'];
        $customer = $data['customer'];
        $seller = $data['seller'];
        $invoice = $data['invoice'];

        $itemRowsHtml = '';
        foreach ($data['items'] as $item) {
            $itemRowsHtml .= '<tr>'
                .'<td><strong>'.$e($item['name']).'</strong><br/><span class="muted">SKU: '.$e($item['sku']).' | '.$e($item['category']).'</span></td>'
                .'<td class="center">'.$e($item['size']).'<br/><span class="muted">'.$e($item['colour']).'</span></td>'
                .'<td class="center">'.$e($item['quantity']).'</td>'
                .'<td class="right">'.$inr((float) $item['sellingPrice']).'</td>'
                .'</tr>';
        }

        $logoHtml = $logoDataUri !== ''
            ? '<img src="'.$logoDataUri.'" alt="V2 BOUTIQUE" class="logo-img" />'
            : '';

        $landmarkHtml = $customer['landmark'] !== ''
            ? '<div class="small">Landmark: '.$e($customer['landmark']).'</div>'
            : '';

        return <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Shipping Label - {$e($order['orderNumber'])}</title>
<style>
  @page { size: 105mm 148mm; margin: 4mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: DejaVu Sans, Arial, Helvetica, sans-serif; color: #000000; background: #FFFFFF; font-size: 9.5px; line-height: 1.3; }
  .sticker { width: 100%; max-width: 390px; margin: 0 auto; border: 1.8px solid #000000; background: #FFFFFF; }
  .box { border-bottom: 1.2px solid #000000; padding: 6px 8px; }
  .box:last-child { border-bottom: none; }
  .header-row { display: table; width: 100%; }
  .header-left { display: table-cell; vertical-align: middle; width: 65%; }
  .header-right { display: table-cell; vertical-align: middle; text-align: right; width: 35%; }
  .brand-wrap { display: table; }
  .logo-img { display: table-cell; width: 32px; height: 32px; border-radius: 4px; vertical-align: middle; margin-right: 7px; }
  .brand-title { font-size: 14px; font-weight: 700; letter-spacing: 1.5px; color: #000000; }
  .brand-sub { font-size: 8px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; }
  .pay-badge { display: inline-block; border: 1.5px solid #000000; padding: 3px 6px; font-size: 9px; font-weight: 700; }
  .section-title { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 3px; }
  .cust-name { font-size: 11px; font-weight: 700; }
  .small { font-size: 8.5px; }
  .muted { font-size: 7.5px; color: #333333; }
  .split { display: table; width: 100%; table-layout: fixed; }
  .col-left { display: table-cell; width: 64%; vertical-align: top; padding-right: 6px; border-right: 1px solid #000000; }
  .col-right { display: table-cell; width: 36%; vertical-align: middle; text-align: center; padding-left: 6px; }
  .barcode-img { width: 100%; height: 38px; display: block; margin-top: 4px; }
  .qr-img { width: 74px; height: 74px; display: inline-block; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 3px; }
  table.items th { border-bottom: 1px solid #000000; font-size: 8px; text-align: left; padding: 2px 3px; text-transform: uppercase; }
  table.items td { border-bottom: 0.6px solid #CCCCCC; padding: 3px 3px; font-size: 8.5px; vertical-align: top; }
  .center { text-align: center; }
  .right { text-align: right; }
  .inv-table { width: 100%; border-collapse: collapse; }
  .inv-table td { padding: 1.5px 0; font-size: 8.5px; }
  .inv-total td { border-top: 1.2px solid #000000; padding-top: 3px; margin-top: 2px; font-size: 10.5px; font-weight: 700; }
</style>
</head>
<body>
  <div class="sticker">
    <div class="box">
      <div class="header-row">
        <div class="header-left">
          <div class="brand-wrap">
            {$logoHtml}
            <div style="display: table-cell; vertical-align: middle; padding-left: 6px;">
              <div class="brand-title">V2 BOUTIQUE</div>
              <div class="brand-sub">Prepaid / Boutique Shipping Label &amp; Invoice</div>
            </div>
          </div>
        </div>
        <div class="header-right">
          <span class="pay-badge">{$e($order['paymentMethod'])} · {$e($order['paymentStatus'])}</span>
        </div>
      </div>
    </div>

    <div class="box">
      <div class="section-title">Deliver To (Customer Address)</div>
      <div class="cust-name">{$e($customer['name'])}</div>
      <div class="small">Phone: <strong>{$e($customer['phone'])}</strong></div>
      <div class="small">{$e($customer['address'])}</div>
      <div class="small"><strong>{$e($customer['city'])}, {$e($customer['state'])} - {$e($customer['pinCode'])}</strong></div>
      {$landmarkHtml}
    </div>

    <div class="box">
      <div class="split">
        <div class="col-left">
          <div class="section-title">Order Information</div>
          <div class="small">Order ID: <strong>{$e($order['orderNumber'])}</strong></div>
          <div class="small">Invoice: <strong>{$e($label['invoiceNumber'])}</strong></div>
          <div class="small">Order Date: {$e($order['orderDateFormatted'])}</div>
          <div class="small">Est. Delivery: <strong>{$e($order['estimatedDeliveryFormatted'])}</strong></div>
          <img src="{$label['barcodeDataUri']}" alt="Barcode" class="barcode-img" />
          <div class="muted center">{$e($label['labelCode'])}</div>
        </div>
        <div class="col-right">
          <img src="{$label['qrDataUri']}" alt="QR Code" class="qr-img" />
          <div class="muted">Scan Order</div>
        </div>
      </div>
    </div>

    <div class="box">
      <div class="section-title">Return Address (If Undelivered)</div>
      <div class="small"><strong>V2 BOUTIQUE</strong> · Seller: <strong>{$e($seller['name'])}</strong></div>
      <div class="small">{$e($seller['businessAddress'])}</div>
      <div class="small">Contact: {$e($seller['contactNumber'])}</div>
    </div>

    <div class="box">
      <div class="section-title">Product Details</div>
      <table class="items">
        <thead>
          <tr>
            <th>Item / SKU / Category</th>
            <th class="center">Size / Colour</th>
            <th class="center">Qty</th>
            <th class="right">Price</th>
          </tr>
        </thead>
        <tbody>
          {$itemRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="box">
      <div class="section-title">Invoice Summary</div>
      <table class="inv-table">
        <tr>
          <td>Total Items ({$e($invoice['totalQuantity'])}) · Gross Amount</td>
          <td class="right">{$inr((float) $invoice['grossAmount'])}</td>
        </tr>
        <tr>
          <td>Discount</td>
          <td class="right">-{$inr((float) $invoice['discount'])}</td>
        </tr>
        <tr>
          <td>Delivery Charge</td>
          <td class="right">{$inr((float) $invoice['deliveryCharge'])}</td>
        </tr>
        <tr>
          <td>Other Charges</td>
          <td class="right">{$inr((float) $invoice['otherCharges'])}</td>
        </tr>
        <tr class="inv-total">
          <td>Final Order Total</td>
          <td class="right">{$inr((float) $invoice['finalTotal'])}</td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>
HTML;
    }

    public function renderLabelPdf(array $data): string
    {
        $options = new Options();
        $options->set('isRemoteEnabled', false);
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('tempDir', sys_get_temp_dir());
        $options->set('fontCache', storage_path('framework/cache'));

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($this->renderLabelHtml($data), 'UTF-8');
        $dompdf->setPaper([0, 0, 297.64, 419.53], 'portrait'); // 105mm x 148mm (A6 thermal/shipping sticker)
        $dompdf->render();

        return $dompdf->output();
    }
}
