<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ShippingLabel;
use Illuminate\Http\JsonResponse;

class TrackOrderController extends Controller
{
    /**
     * Public, privacy-safe order tracking lookup by label code (V2LBL-...) or order number.
     * Never exposes customer phone numbers, full addresses, or payment details.
     */
    public function show(string $code): JsonResponse
    {
        $normalized = strtoupper(trim(urldecode($code)));
        if ($normalized === '') {
            return response()->json([
                'success' => false,
                'message' => 'Please provide a valid tracking code or order number.',
            ], 404);
        }

        $label = ShippingLabel::query()
            ->where('label_code', $normalized)
            ->orWhere('order_number', $normalized)
            ->first();

        $order = $label
            ? Order::query()->with('items')->find((string) $label->order_id)
            : Order::query()->with('items')->where('order_number', $normalized)->first();

        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'No order found for this tracking reference.',
            ], 404);
        }

        $address = is_array($order->delivery_address_snapshot)
            ? $order->delivery_address_snapshot
            : [];

        $estimatedDays = (int) config('store.estimated_delivery_days', 7);
        $estimatedDate = $order->estimated_delivery_date
            ?? $order->created_at?->copy()->addDays($estimatedDays);

        $itemCount = $order->items->sum(fn ($item) => (int) ($item->quantity ?? 1));

        return response()->json([
            'success' => true,
            'data' => [
                'orderNumber' => (string) $order->order_number,
                'labelCode' => (string) ($label?->label_code ?: 'V2LBL-'.strtoupper((string) $order->order_number)),
                'orderStatus' => strtolower((string) $order->order_status),
                'orderDate' => $order->created_at?->toIso8601String(),
                'orderDateFormatted' => $order->created_at?->timezone('Asia/Kolkata')->format('d M Y') ?? '—',
                'estimatedDeliveryDate' => $estimatedDate?->toIso8601String(),
                'estimatedDeliveryFormatted' => $estimatedDate?->timezone('Asia/Kolkata')->format('d M Y') ?? '—',
                'destinationCity' => (string) ($address['city'] ?? ''),
                'destinationState' => (string) ($address['state'] ?? ''),
                'itemCount' => max(1, (int) $itemCount),
            ],
        ]);
    }
}
