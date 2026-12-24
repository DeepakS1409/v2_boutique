<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AdminOrderController extends Controller
{
    private const ALLOWED_TRANSITIONS = [
        'new' => 'accepted',
        'pending' => 'accepted',
        'confirmed' => 'accepted',
        'accepted' => 'packed',
        'packed' => 'dispatched',
        'dispatched' => 'delivered',
    ];

    private function serializeOrder(Order $order): array
    {
        $address = is_array($order->delivery_address_snapshot)
            ? $order->delivery_address_snapshot
            : [];

        $items = $order->items->map(fn ($item) => [
            'id' => $item->id,
            'productId' => $item->product_id,
            'name' => $item->product_name_snapshot,
            'image' => $item->product_image_snapshot,
            'size' => $item->selected_size,
            'colour' => $item->selected_colour,
            'quantity' => (int) $item->quantity,
            'unitPrice' => (float) $item->unit_price,
            'lineTotal' => (float) $item->line_total,
        ])->values();

        $itemsSummary = $items
            ->map(fn (array $item) => "{$item['name']} × {$item['quantity']} ({$item['size']})")
            ->implode(', ');

        return [
            'id' => $order->id,
            'orderNumber' => $order->order_number,
            'customerName' => $address['fullName']
                ?? $address['full_name']
                ?? $order->user?->name
                ?? 'Customer',
            'customerEmail' => $order->user?->email ?? null,
            'customerMobile' => $address['mobileNumber']
                ?? $address['mobile_number']
                ?? $order->user?->mobile_number
                ?? null,
            'deliveryCity' => $address['city'] ?? '—',
            'deliveryAddress' => $address,
            'itemsSummary' => $itemsSummary ?: 'No items recorded',
            'items' => $items,
            'subtotal' => (float) $order->subtotal,
            'deliveryCharge' => (float) $order->delivery_charge,
            'discount' => (float) $order->discount,
            'totalAmount' => (float) $order->total_amount,
            'paymentMethod' => $order->payment_method,
            'paymentStatus' => $order->payment_status,
            'orderStatus' => strtolower((string) $order->order_status),
            'createdAt' => $order->created_at?->toIso8601String(),
        ];
    }

    public function index(): JsonResponse
    {
        $orders = Order::query()
            ->with(['items', 'user'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders->map(fn (Order $order) => $this->serializeOrder($order))->values(),
        ]);
    }

    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'status' => ['required', 'string', 'in:accepted,packed,dispatched,delivered'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid target order status.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $order = Order::query()->with(['items', 'user'])->find($id);
        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        $currentStatus = strtolower((string) ($order->order_status ?: 'pending'));
        $requestedStatus = strtolower((string) $request->input('status'));

        if ($currentStatus === 'delivered') {
            return response()->json([
                'success' => false,
                'message' => 'This order is already delivered and cannot be changed.',
            ], 422);
        }

        if ($currentStatus === 'cancelled') {
            return response()->json([
                'success' => false,
                'message' => 'Cancelled orders cannot be updated.',
            ], 422);
        }

        $expectedNext = self::ALLOWED_TRANSITIONS[$currentStatus] ?? null;
        if (! $expectedNext || $requestedStatus !== $expectedNext) {
            return response()->json([
                'success' => false,
                'message' => "Invalid status transition from '{$currentStatus}' to '{$requestedStatus}'.",
            ], 422);
        }

        $order->order_status = $requestedStatus;
        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Order status updated to '.ucfirst($requestedStatus).'.',
            'data' => $this->serializeOrder($order->fresh(['items', 'user'])),
        ]);
    }
}
