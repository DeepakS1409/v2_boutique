<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Support\OrderPlacementService;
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

        $items = $order->items->map(function ($item) {
            $snapshotImage = $item->product_image_snapshot;
            if (! $snapshotImage && $item->product) {
                $snapshotImage = $item->product->images->sortBy('image_position')->first()?->image_url ?? '';
            }

            return [
                'id' => $item->id,
                'productId' => $item->product_id,
                'name' => $item->product_name_snapshot,
                'image' => $snapshotImage,
                'size' => $item->selected_size,
                'colour' => $item->selected_colour,
                'quantity' => (int) $item->quantity,
                'unitPrice' => (float) $item->unit_price,
                'lineTotal' => (float) $item->line_total,
            ];
        })->values();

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
            'estimatedDeliveryDate' => ($order->estimated_delivery_date
                ?? $order->created_at?->copy()->addDays((int) config('store.estimated_delivery_days', 7)))?->toIso8601String(),
            'createdAt' => $order->created_at?->toIso8601String(),
        ];
    }

    public function index(): JsonResponse
    {
        $orders = Order::query()
            ->with(['items.product.images', 'user'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders->map(fn (Order $order) => $this->serializeOrder($order))->values(),
        ]);
    }

    public function directOptions(): JsonResponse
    {
        $customers = User::query()
            ->with('addresses')
            ->where('role', 'customer')
            ->orderBy('name')
            ->get()
            ->map(fn (User $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'email' => $c->email,
                'mobileNumber' => $c->mobile_number,
                'addresses' => $c->addresses->map(fn ($a) => [
                    'id' => $a->id,
                    'fullName' => $a->full_name,
                    'mobileNumber' => $a->mobile_number,
                    'houseFlat' => $a->house_flat,
                    'street' => $a->street,
                    'area' => $a->area,
                    'city' => $a->city,
                    'state' => $a->state,
                    'pinCode' => $a->pin_code,
                    'landmark' => $a->landmark,
                    'isDefault' => (bool) $a->is_default,
                ])->values(),
            ])->values();

        $products = Product::query()
            ->with(['images', 'variants'])
            ->where('status', 'active')
            ->where('stock_quantity', '>', 0)
            ->orderBy('name')
            ->get()
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'slug' => $p->slug,
                'name' => $p->name,
                'price' => (float) $p->selling_price,
                'stockQuantity' => (int) $p->stock_quantity,
                'image' => $p->images->sortBy('image_position')->first()?->image_url ?? '',
                'variants' => $p->variants
                    ->filter(fn ($v) => $v->is_available && (int) $v->stock_quantity > 0)
                    ->map(fn ($v) => [
                        'size' => $v->size,
                        'colourName' => $v->colour_name,
                        'stockQuantity' => (int) $v->stock_quantity,
                    ])->values(),
            ])->values();

        return response()->json([
            'success' => true,
            'data' => [
                'customers' => $customers,
                'products' => $products,
            ],
        ]);
    }

    public function storeDirect(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'customerId' => ['required', 'string'],
            'address' => ['required', 'array'],
            'address.fullName' => ['required', 'string', 'max:255'],
            'address.mobileNumber' => ['required', 'string', 'max:20'],
            'address.houseFlat' => ['required', 'string', 'max:255'],
            'address.street' => ['required', 'string', 'max:255'],
            'address.area' => ['required', 'string', 'max:255'],
            'address.city' => ['required', 'string', 'max:120'],
            'address.state' => ['required', 'string', 'max:120'],
            'address.pinCode' => ['required', 'string', 'max:20'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'string'],
            'items.*.slug' => ['nullable', 'string'],
            'items.*.size' => ['required', 'string', 'max:50'],
            'items.*.colour' => ['required', 'string', 'max:80'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10'],
            'paymentMethod' => ['required', 'string', 'in:cod,prepaid'],
            'idempotencyKey' => ['required', 'string', 'max:120'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please complete all required direct order fields.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $customer = User::query()
            ->where('role', 'customer')
            ->find((string) $request->input('customerId'));

        if (! $customer) {
            return response()->json([
                'success' => false,
                'message' => 'Selected customer account was not found.',
            ], 404);
        }

        $paymentMethod = $request->input('paymentMethod') === 'prepaid' ? 'razorpay' : 'cod';

        $result = OrderPlacementService::placeOrder(
            $customer,
            $request->input('address'),
            $request->input('items'),
            $paymentMethod,
            trim((string) $request->input('idempotencyKey')),
            false
        );

        if (isset($result['error'])) {
            return response()->json([
                'success' => false,
                'message' => $result['error'],
            ], $result['status']);
        }

        return response()->json([
            'success' => true,
            'message' => 'Direct order created successfully.',
            'data' => $this->serializeOrder($result['order']),
        ], $result['duplicate'] ? 200 : 201);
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

    public function markPaid(string $id): JsonResponse
    {
        $order = Order::query()->with(['items', 'user'])->find($id);
        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        if ($order->order_status === 'cancelled') {
            return response()->json([
                'success' => false,
                'message' => 'Cancelled orders cannot be marked as paid.',
            ], 422);
        }

        if ($order->payment_status === 'paid') {
            return response()->json([
                'success' => false,
                'message' => 'This order is already marked as paid.',
            ], 422);
        }

        $order->payment_status = 'paid';
        $order->save();

        Payment::query()
            ->where('order_id', $order->id)
            ->update([
                'status' => 'captured',
                'verified_at' => now(),
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment verified and marked as Paid.',
            'data' => $this->serializeOrder($order->fresh(['items', 'user'])),
        ]);
    }
}
