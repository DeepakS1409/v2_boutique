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
                .'<td class="item-name"><strong>'.$e($item['name']).'</strong><br/><span class="muted">SKU: '.$e($item['sku']).' · '.$e($item['category']).'</span></td>'
                .'<td class="center">'.$e($item['size']).'<br/><span class="muted">'.$e($item['colour']).'</span></td>'
                .'<td class="center">'.$e($item['quantity']).'</td>'
                .'<td class="right">'.$inr((float) $item['sellingPrice']).'</td>'
                .'<td class="right"><strong>'.$inr((float) $item['lineTotal']).'</strong></td>'
                .'</tr>';
        }

        $logoHtml = $logoDataUri !== ''
            ? '<img src="'.$logoDataUri.'" alt="V2 BOUTIQUE" class="logo-img" />'
            : '';

        $landmarkHtml = $customer['landmark'] !== ''
            ? '<div class="addr-line" style="margin-top: 3px;">Landmark: '.$e($customer['landmark']).'</div>'
            : '';

        $discountRowHtml = (float) $invoice['discount'] > 0
            ? '<tr><td>Discount</td><td class="right">-'.$inr((float) $invoice['discount']).'</td></tr>'
            : '';

        return <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Shipping Label - {$e($order['orderNumber'])}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: DejaVu Sans, Arial, Helvetica, sans-serif; color: #111111; background: #FFFFFF; font-size: 10.5px; line-height: 1.42; }
  .label-sheet { width: 100%; border: 2px solid #111111; background: #FFFFFF; page-break-inside: avoid; }
  .section { border-bottom: 1.2px solid #111111; padding: 14px 16px; }
  .section:last-child { border-bottom: none; }
  .tbl { display: table; width: 100%; table-layout: fixed; }
  .cell { display: table-cell; vertical-align: top; }
  .cell-mid { display: table-cell; vertical-align: middle; }
  .logo-img { width: 42px; height: 42px; border-radius: 6px; vertical-align: middle; }
  .brand-title { font-size: 18px; font-weight: 700; letter-spacing: 1.8px; color: #111111; }
  .brand-sub { font-size: 9px; font-weight: 700; letter-spacing: 0.7px; text-transform: uppercase; color: #444444; margin-top: 2px; }
  .order-id-box { text-align: right; }
  .order-id { font-size: 14px; font-weight: 700; color: #111111; }
  .meta-line { font-size: 9.5px; color: #333333; margin-top: 3px; }
  .sec-label { font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.9px; color: #444444; margin-bottom: 6px; border-bottom: 0.8px solid #DDDDDD; padding-bottom: 3px; }
  .recipient-col { width: 60%; padding-right: 16px; border-right: 1.2px solid #111111; }
  .status-col { width: 40%; padding-left: 16px; }
  .cust-name { font-size: 15px; font-weight: 700; color: #000000; margin-bottom: 4px; }
  .cust-phone { font-size: 11.5px; font-weight: 700; color: #111111; margin-bottom: 6px; }
  .addr-line { font-size: 11px; color: #111111; line-height: 1.48; word-wrap: break-word; overflow-wrap: break-word; }
  .addr-city { font-size: 11.5px; font-weight: 700; color: #000000; margin-top: 4px; }
  .pay-badge { display: inline-block; border: 1.6px solid #111111; padding: 5px 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; margin-bottom: 8px; }
  .info-row { font-size: 10px; color: #222222; margin-top: 4px; }
  .sender-col { width: 44%; padding-right: 16px; border-right: 1.2px solid #111111; }
  .tracking-col { width: 56%; padding-left: 16px; vertical-align: middle; }
  .codes-tbl { display: table; width: 100%; table-layout: fixed; margin-top: 4px; }
  .barcode-cell { display: table-cell; width: 68%; vertical-align: middle; padding-right: 10px; text-align: center; }
  .qr-cell { display: table-cell; width: 32%; vertical-align: middle; text-align: center; }
  .barcode-img { width: 100%; height: 52px; display: block; }
  .qr-img { width: 84px; height: 84px; display: inline-block; }
  .code-text { font-size: 9.5px; font-weight: 700; letter-spacing: 0.8px; color: #111111; margin-top: 4px; }
  .muted { font-size: 8.5px; color: #555555; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 4px; }
  table.items th { border-bottom: 1.2px solid #111111; font-size: 8.5px; text-align: left; padding: 6px 6px; text-transform: uppercase; letter-spacing: 0.5px; color: #333333; background: #F7F7F7; }
  table.items td { border-bottom: 0.8px solid #E2E2E2; padding: 8px 6px; font-size: 10px; vertical-align: top; }
  .item-name { word-wrap: break-word; overflow-wrap: break-word; }
  .center { text-align: center; }
  .right { text-align: right; }
  .inv-table { width: 100%; border-collapse: collapse; }
  .inv-table td { padding: 4px 0; font-size: 10.5px; color: #222222; }
  .inv-total td { border-top: 1.5px solid #111111; padding-top: 8px; margin-top: 4px; font-size: 13px; font-weight: 700; color: #000000; }
  .footer-note { margin-top: 12px; padding-top: 10px; border-top: 1px dashed #BBBBBB; font-size: 9px; color: #555555; text-align: center; }
</style>
</head>
<body>
  <div class="label-sheet">
    <!-- 1. Branding & Order ID -->
    <div class="section">
      <div class="tbl">
        <div class="cell-mid" style="width: 55%;">
          <div class="tbl">
            <div class="cell-mid" style="width: 48px;">{$logoHtml}</div>
            <div class="cell-mid" style="padding-left: 8px;">
              <div class="brand-title">V2 BOUTIQUE</div>
              <div class="brand-sub">Official Courier Shipping Label &amp; Invoice</div>
            </div>
          </div>
        </div>
        <div class="cell-mid order-id-box" style="width: 45%;">
          <div class="order-id">Order: {$e($order['orderNumber'])}</div>
          <div class="meta-line">Invoice: <strong>{$e($label['invoiceNumber'])}</strong></div>
          <div class="meta-line">Order Date: {$e($order['orderDateFormatted'])}</div>
        </div>
      </div>
    </div>

    <!-- 2. Recipient Details + Payment & Shipping Status -->
    <div class="section">
      <div class="tbl">
        <div class="cell recipient-col">
          <div class="sec-label">Deliver To (Recipient Details)</div>
          <div class="cust-name">{$e($customer['name'])}</div>
          <div class="cust-phone">Phone: {$e($customer['phone'])}</div>
          <div class="addr-line">{$e($customer['address'])}</div>
          <div class="addr-city">{$e($customer['city'])}, {$e($customer['state'])} - {$e($customer['pinCode'])}</div>
          {$landmarkHtml}
        </div>
        <div class="cell status-col">
          <div class="sec-label">Payment &amp; Shipping Status</div>
          <div><span class="pay-badge">{$e($order['paymentMethod'])} · {$e($order['paymentStatus'])}</span></div>
          <div class="info-row">Shipping Status: <strong>{$e(strtoupper($order['orderStatus']))}</strong></div>
          <div class="info-row">Est. Delivery: <strong>{$e($order['estimatedDeliveryFormatted'])}</strong></div>
          <div class="info-row">Total Items: <strong>{$e($invoice['totalQuantity'])}</strong></div>
        </div>
      </div>
    </div>

    <!-- 3. Sender Details + Barcode / QR Code -->
    <div class="section">
      <div class="tbl">
        <div class="cell sender-col">
          <div class="sec-label">From / Return Address</div>
          <div class="addr-line"><strong>V2 BOUTIQUE</strong></div>
          <div class="info-row">Seller: <strong>{$e($seller['name'])}</strong></div>
          <div class="addr-line" style="margin-top: 4px; font-size: 10px;">{$e($seller['businessAddress'])}</div>
          <div class="info-row" style="margin-top: 5px;">Contact: <strong>{$e($seller['contactNumber'])}</strong></div>
        </div>
        <div class="cell tracking-col">
          <div class="sec-label">Tracking Barcode &amp; QR Verification</div>
          <div class="codes-tbl">
            <div class="barcode-cell">
              <img src="{$label['barcodeDataUri']}" alt="Barcode" class="barcode-img" />
              <div class="code-text">{$e($label['labelCode'])}</div>
            </div>
            <div class="qr-cell">
              <img src="{$label['qrDataUri']}" alt="QR Code" class="qr-img" />
              <div class="muted" style="margin-top: 2px;">Scan Order</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Product Details -->
    <div class="section">
      <div class="sec-label">Order &amp; Product Details</div>
      <table class="items">
        <thead>
          <tr>
            <th>Product / SKU / Category</th>
            <th class="center" style="width: 85px;">Size / Colour</th>
            <th class="center" style="width: 45px;">Qty</th>
            <th class="right" style="width: 75px;">Unit Price</th>
            <th class="right" style="width: 80px;">Total</th>
          </tr>
        </thead>
        <tbody>
          {$itemRowsHtml}
        </tbody>
      </table>
    </div>

    <!-- 5. Invoice Summary & Footer -->
    <div class="section">
      <div class="sec-label">Invoice &amp; Payment Summary</div>
      <table class="inv-table">
        <tr>
          <td>Items Subtotal ({$e($invoice['totalQuantity'])} items)</td>
          <td class="right">{$inr((float) $invoice['grossAmount'])}</td>
        </tr>
        {$discountRowHtml}
        <tr>
          <td>Delivery Charge</td>
          <td class="right">{$inr((float) $invoice['deliveryCharge'])}</td>
        </tr>
        <tr class="inv-total">
          <td>Final Payable / Order Total</td>
          <td class="right">{$inr((float) $invoice['finalTotal'])}</td>
        </tr>
      </table>
      <div class="footer-note">
        V2 BOUTIQUE · Seller: {$e($seller['name'])} · Thank you for shopping with us. Please verify package seal upon delivery.
      </div>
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
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        return $dompdf->output();
    }
}
