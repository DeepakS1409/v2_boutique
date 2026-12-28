<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ShippingLabel;
use App\Services\ShippingLabelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminShippingLabelController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));
        $orders = Order::query()
            ->with(['user', 'items'])
            ->orderByDesc('created_at')
            ->get();

        $labelsByOrderId = ShippingLabel::query()
            ->get()
            ->keyBy(fn (ShippingLabel $l) => (string) $l->order_id);

        $estimatedDays = (int) config('store.estimated_delivery_days', 7);

        $rows = $orders->map(function (Order $order) use ($labelsByOrderId, $estimatedDays) {
            $address = is_array($order->delivery_address_snapshot) ? $order->delivery_address_snapshot : [];
            $customerName = (string) ($address['fullName'] ?? $address['full_name'] ?? $order->user?->name ?? 'Customer');
            $customerMobile = (string) ($address['mobileNumber'] ?? $address['mobile_number'] ?? $order->user?->mobile_number ?? '');
            $label = $labelsByOrderId->get((string) $order->id);
            $estimatedDate = $order->estimated_delivery_date
                ?? $order->created_at?->copy()->addDays($estimatedDays);

            return [
                'orderId' => (string) $order->id,
                'orderNumber' => (string) $order->order_number,
                'customerName' => $customerName,
                'customerMobile' => $customerMobile,
                'deliveryCity' => (string) ($address['city'] ?? '—'),
                'orderStatus' => strtolower((string) $order->order_status),
                'paymentStatus' => (string) $order->payment_status,
                'totalAmount' => (float) $order->total_amount,
                'itemCount' => $order->items->sum('quantity'),
                'createdAt' => $order->created_at?->toIso8601String(),
                'estimatedDeliveryDate' => $estimatedDate?->toIso8601String(),
                'hasLabel' => $label !== null,
                'labelCode' => $label?->label_code,
                'invoiceNumber' => $label?->invoice_number,
                'generatedCount' => (int) ($label?->generated_count ?? 0),
                'lastGeneratedAt' => $label?->last_generated_at?->toIso8601String(),
            ];
        });

        if ($query !== '') {
            $needle = strtolower($query);
            $rows = $rows->filter(function (array $row) use ($needle) {
                return str_contains(strtolower($row['orderNumber']), $needle)
                    || str_contains(strtolower($row['orderId']), $needle)
                    || str_contains(strtolower($row['customerName']), $needle)
                    || str_contains(strtolower($row['customerMobile']), $needle)
                    || ($row['labelCode'] && str_contains(strtolower((string) $row['labelCode']), $needle));
            });
        }

        return response()->json([
            'success' => true,
            'data' => $rows->values(),
        ]);
    }

    public function generate(Request $request, string $orderId, ShippingLabelService $service): JsonResponse
    {
        $order = Order::query()->with(['items.product.category', 'user'])->find($orderId)
            ?? Order::query()->with(['items.product.category', 'user'])->where('order_number', $orderId)->first();

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $existing = ShippingLabel::query()->where('order_id', (string) $order->id)->first();
        $labelCode = $service->resolveOrCreateLabelCode($order, $existing);
        $invoiceNumber = $existing?->invoice_number ?: 'INV-'.strtoupper((string) $order->order_number);

        $label = ShippingLabel::updateOrCreate(
            ['order_id' => (string) $order->id],
            [
                'order_number' => (string) $order->order_number,
                'label_code' => $labelCode,
                'invoice_number' => $invoiceNumber,
                'generated_count' => ($existing?->generated_count ?? 0) + 1,
                'last_generated_at' => now(),
                'generated_by_user_id' => (string) $request->user()->id,
            ]
        );

        $data = $service->buildLabelData($order, $label->fresh());
        $html = $service->renderLabelHtml($data);

        return response()->json([
            'success' => true,
            'message' => $existing ? 'Shipping label regenerated.' : 'Shipping label generated.',
            'data' => [
                'label' => $data,
                'html' => $html,
            ],
        ]);
    }

    public function show(string $orderId, ShippingLabelService $service): JsonResponse
    {
        $order = Order::query()->with(['items.product.category', 'user'])->find($orderId)
            ?? Order::query()->with(['items.product.category', 'user'])->where('order_number', $orderId)->first();

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $label = ShippingLabel::query()->where('order_id', (string) $order->id)->first();
        $data = $service->buildLabelData($order, $label);
        $html = $service->renderLabelHtml($data);

        return response()->json([
            'success' => true,
            'data' => [
                'label' => $data,
                'html' => $html,
            ],
        ]);
    }

    public function pdf(string $orderId, ShippingLabelService $service): Response|JsonResponse
    {
        $order = Order::query()->with(['items.product.category', 'user'])->find($orderId)
            ?? Order::query()->with(['items.product.category', 'user'])->where('order_number', $orderId)->first();

        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $label = ShippingLabel::query()->where('order_id', (string) $order->id)->first();
        if (! $label) {
            $labelCode = $service->resolveOrCreateLabelCode($order);
            $label = ShippingLabel::updateOrCreate(
                ['order_id' => (string) $order->id],
                [
                    'order_number' => (string) $order->order_number,
                    'label_code' => $labelCode,
                    'invoice_number' => 'INV-'.strtoupper((string) $order->order_number),
                    'generated_count' => 1,
                    'last_generated_at' => now(),
                ]
            );
        }

        try {
            $data = $service->buildLabelData($order, $label);
            $pdfBinary = $service->renderLabelPdf($data);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Failed to generate shipping label PDF. Please try again.',
            ], 500);
        }

        $filename = 'V2-Label-'.$order->order_number.'.pdf';

        return response($pdfBinary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    public function scan(string $code, ShippingLabelService $service): JsonResponse
    {
        $raw = urldecode(trim($code));
        if (str_contains($raw, 'scan=')) {
            parse_str((string) parse_url($raw, PHP_URL_QUERY), $qs);
            if (! empty($qs['scan'])) {
                $raw = trim((string) $qs['scan']);
            }
        }

        $normalized = strtoupper($raw);
        $label = ShippingLabel::query()
            ->where('label_code', $normalized)
            ->orWhere('order_number', $normalized)
            ->first();

        $order = $label
            ? Order::query()->with(['items.product.category', 'user'])->find((string) $label->order_id)
            : Order::query()
                ->with(['items.product.category', 'user'])
                ->where('order_number', $normalized)
                ->orWhere('_id', $raw)
                ->first();

        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'No order found for scanned code "'.$raw.'".',
            ], 404);
        }

        $data = $service->buildLabelData($order, $label);
        $html = $service->renderLabelHtml($data);

        return response()->json([
            'success' => true,
            'message' => 'Order retrieved from scanned code.',
            'data' => [
                'label' => $data,
                'html' => $html,
            ],
        ]);
    }
}
