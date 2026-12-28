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
                .'<td class="item-name"><strong>'.$e($item['name']).'</strong> <span class="muted">('.$e($item['size']).' / '.$e($item['colour']).')</span></td>'
                .'<td class="center">'.$e($item['quantity']).'</td>'
                .'<td class="right">'.$inr((float) $item['lineTotal']).'</td>'
                .'</tr>';
        }

        $logoHtml = $logoDataUri !== ''
            ? '<img src="'.$logoDataUri.'" alt="V2 BOUTIQUE" class="logo-img" />'
            : '';

        $landmarkHtml = $customer['landmark'] !== ''
            ? '<div class="addr-line">Landmark: '.$e($customer['landmark']).'</div>'
            : '';

        $discountRowHtml = (float) $invoice['discount'] > 0
            ? '<span>Discount: -'.$inr((float) $invoice['discount']).'</span> · '
            : '';

        return <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Shipping Label - {$e($order['orderNumber'])}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: DejaVu Sans, Arial, Helvetica, sans-serif; color: #111111; background: #FFFFFF; font-size: 9px; line-height: 1.32; }
  .label-sheet { width: 100%; border: 1.6px solid #111111; background: #FFFFFF; page-break-inside: avoid; }
  .section { border-bottom: 1px solid #111111; padding: 7px 10px; }
  .section:last-child { border-bottom: none; }
  .tbl { display: table; width: 100%; table-layout: fixed; }
  .cell { display: table-cell; vertical-align: top; }
  .cell-mid { display: table-cell; vertical-align: middle; }
  .logo-img { width: 28px; height: 28px; border-radius: 4px; vertical-align: middle; }
  .brand-title { font-size: 13.5px; font-weight: 700; letter-spacing: 1.4px; color: #111111; }
  .brand-sub { font-size: 7.5px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; color: #444444; }
  .order-id-box { text-align: right; }
  .order-id { font-size: 11px; font-weight: 700; color: #111111; }
  .meta-line { font-size: 8px; color: #333333; margin-top: 1px; }
  .sec-label { font-size: 7.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #444444; margin-bottom: 3px; }
  .recipient-col { width: 58%; padding-right: 10px; border-right: 1px solid #111111; }
  .tracking-col { width: 42%; padding-left: 10px; vertical-align: middle; }
  .cust-name { font-size: 11.5px; font-weight: 700; color: #000000; margin-bottom: 2px; }
  .cust-phone { font-size: 9.5px; font-weight: 700; color: #111111; margin-bottom: 3px; }
  .addr-line { font-size: 9px; color: #111111; word-wrap: break-word; overflow-wrap: break-word; }
  .pay-row { margin-bottom: 6px; text-align: center; }
  .pay-badge { display: inline-block; border: 1.3px solid #111111; padding: 2.5px 8px; font-size: 8.5px; font-weight: 700; letter-spacing: 0.4px; }
  .codes-tbl { display: table; width: 100%; table-layout: fixed; }
  .barcode-cell { display: table-cell; width: 68%; vertical-align: middle; padding-right: 6px; text-align: center; }
  .qr-cell { display: table-cell; width: 32%; vertical-align: middle; text-align: center; }
  .barcode-img { width: 100%; height: 34px; display: block; }
  .qr-img { width: 58px; height: 58px; display: inline-block; }
  .muted { font-size: 7.5px; color: #444444; }
  .sender-col { width: 40%; padding-right: 10px; border-right: 1px solid #111111; }
  .order-col { width: 60%; padding-left: 10px; }
  table.items { width: 100%; border-collapse: collapse; }
  table.items th { border-bottom: 1px solid #111111; font-size: 7.5px; text-align: left; padding: 2px 3px; text-transform: uppercase; color: #333333; }
  table.items td { border-bottom: 0.5px solid #DDDDDD; padding: 2.5px 3px; font-size: 8.5px; vertical-align: top; }
  .item-name { word-wrap: break-word; overflow-wrap: break-word; }
  .center { text-align: center; }
  .right { text-align: right; }
  .totals-bar { margin-top: 5px; padding-top: 4px; border-top: 1px solid #111111; display: table; width: 100%; }
  .totals-left { display: table-cell; font-size: 8px; color: #333333; vertical-align: middle; }
  .totals-right { display: table-cell; text-align: right; font-size: 10px; font-weight: 700; color: #000000; vertical-align: middle; }
  .cut-hint { margin-top: 8px; border-top: 1px dashed #BBBBBB; padding-top: 3px; text-align: center; font-size: 7.5px; color: #777777; }
</style>
</head>
<body>
  <div class="label-sheet">
    <!-- 1. Header: V2 BOUTIQUE branding & Order ID -->
    <div class="section">
      <div class="tbl">
        <div class="cell-mid" style="width: 55%;">
          <div class="tbl">
            <div class="cell-mid" style="width: 34px;">{$logoHtml}</div>
            <div class="cell-mid" style="padding-left: 6px;">
              <div class="brand-title">V2 BOUTIQUE</div>
              <div class="brand-sub">Shipping Label &amp; Order Invoice</div>
            </div>
          </div>
        </div>
        <div class="cell-mid order-id-box" style="width: 45%;">
          <div class="order-id">Order: {$e($order['orderNumber'])}</div>
          <div class="meta-line">Invoice: <strong>{$e($label['invoiceNumber'])}</strong> · Date: {$e($order['orderDateFormatted'])}</div>
          <div class="meta-line">Est. Delivery: <strong>{$e($order['estimatedDeliveryFormatted'])}</strong></div>
        </div>
      </div>
    </div>

    <!-- 2. Recipient Details (Prominent) + Payment & Barcode/QR -->
    <div class="section">
      <div class="tbl">
        <div class="cell recipient-col">
          <div class="sec-label">Deliver To (Recipient)</div>
          <div class="cust-name">{$e($customer['name'])}</div>
          <div class="cust-phone">Phone: {$e($customer['phone'])}</div>
          <div class="addr-line">{$e($customer['address'])}</div>
          <div class="addr-line"><strong>{$e($customer['city'])}, {$e($customer['state'])} - {$e($customer['pinCode'])}</strong></div>
          {$landmarkHtml}
        </div>
        <div class="cell tracking-col">
          <div class="pay-row">
            <span class="pay-badge">{$e($order['paymentMethod'])} · {$e($order['paymentStatus'])}</span>
          </div>
          <div class="codes-tbl">
            <div class="barcode-cell">
              <img src="{$label['barcodeDataUri']}" alt="Barcode" class="barcode-img" />
              <div class="muted" style="margin-top: 2px;">{$e($label['labelCode'])}</div>
            </div>
            <div class="qr-cell">
              <img src="{$label['qrDataUri']}" alt="QR Code" class="qr-img" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Sender Details + 4. Order Details & Invoice Summary -->
    <div class="section">
      <div class="tbl">
        <div class="cell sender-col">
          <div class="sec-label">From / Return Address</div>
          <div class="addr-line"><strong>V2 BOUTIQUE</strong> · Seller: <strong>{$e($seller['name'])}</strong></div>
          <div class="addr-line" style="margin-top: 2px;">{$e($seller['businessAddress'])}</div>
          <div class="addr-line" style="margin-top: 2px;">Contact: <strong>{$e($seller['contactNumber'])}</strong></div>
        </div>
        <div class="cell order-col">
          <div class="sec-label">Order Details ({$e($invoice['totalQuantity'])} Items)</div>
          <table class="items">
            <thead>
              <tr>
                <th>Product</th>
                <th class="center" style="width: 34px;">Qty</th>
                <th class="right" style="width: 62px;">Amount</th>
              </tr>
            </thead>
            <tbody>
              {$itemRowsHtml}
            </tbody>
          </table>
          <div class="totals-bar">
            <div class="totals-left">
              Subtotal: {$inr((float) $invoice['grossAmount'])} · {$discountRowHtml}Delivery: {$inr((float) $invoice['deliveryCharge'])}
            </div>
            <div class="totals-right">
              Total: {$inr((float) $invoice['finalTotal'])}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="cut-hint">Fold / Cut Along Line — V2 BOUTIQUE</div>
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
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        return $dompdf->output();
    }
}
