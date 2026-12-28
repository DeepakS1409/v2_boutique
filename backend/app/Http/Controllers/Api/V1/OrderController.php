<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\OrderPlacementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class OrderController extends Controller
{
    private function serializeCustomerOrder(Order $order): array
    {
        return [
            'id' => $order->id,
            'orderNumber' => $order->order_number,
            'deliveryAddress' => $order->delivery_address_snapshot ?? [],
            'subtotal' => (float) $order->subtotal,
            'deliveryCharge' => (float) $order->delivery_charge,
            'discount' => (float) $order->discount,
            'totalAmount' => (float) $order->total_amount,
            'paymentMethod' => $order->payment_method,
            'paymentStatus' => $order->payment_status,
            'orderStatus' => $order->order_status,
            'estimatedDeliveryDate' => ($order->estimated_delivery_date
                ?? $order->created_at?->copy()->addDays((int) config('store.estimated_delivery_days', 7)))?->toIso8601String(),
            'createdAt' => $order->created_at?->toIso8601String(),
            'items' => $order->items->map(function (OrderItem $item) {
                $snapshotImage = $item->product_image_snapshot;
                if (! $snapshotImage && $item->product) {
                    $snapshotImage = $item->product->images->sortBy('image_position')->first()?->image_url ?? '';
                }

                return [
                    'id' => $item->id,
                    'productId' => $item->product_id,
                    'productNameSnapshot' => $item->product_name_snapshot,
                    'productImageSnapshot' => $snapshotImage,
                    'selectedSize' => $item->selected_size,
                    'selectedColour' => $item->selected_colour,
                    'quantity' => (int) $item->quantity,
                    'unitPrice' => (float) $item->unit_price,
                    'lineTotal' => (float) $item->line_total,
                ];
            })->values(),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $orders = Order::query()
            ->with('items')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders->map(fn (Order $o) => $this->serializeCustomerOrder($o))->values(),
        ]);
    }

    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->with('items')
            ->where('order_number', $orderNumber)
            ->where('user_id', $request->user()->id)
            ->first();

        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->serializeCustomerOrder($order),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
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
            'paymentMethod' => ['nullable', 'string', 'in:whatsapp,cod'],
            'idempotencyKey' => ['required', 'string', 'max:120'],
            'isBuyNow' => ['nullable', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please check your delivery address and cart items.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $idempotencyKey = trim((string) $request->input('idempotencyKey'));
        $paymentMethod = (string) ($request->input('paymentMethod') ?: 'whatsapp');

        $result = OrderPlacementService::placeOrder(
            $user,
            $request->input('address'),
            $request->input('items'),
            $paymentMethod,
            $idempotencyKey,
            ! $request->boolean('isBuyNow')
        );

        if (isset($result['error'])) {
            return response()->json([
                'success' => false,
                'message' => $result['error'],
            ], $result['status']);
        }

        /** @var Order $order */
        $order = $result['order'];

        return response()->json([
            'success' => true,
            'message' => $result['duplicate'] ? 'Order already placed.' : 'Order placed successfully.',
            'data' => [
                'orderId' => $order->id,
                'orderNumber' => $order->order_number,
                'subtotal' => (float) $order->subtotal,
                'deliveryCharge' => (float) $order->delivery_charge,
                'totalAmount' => (float) $order->total_amount,
                'paymentMethod' => $order->payment_method,
                'paymentStatus' => $order->payment_status,
                'orderStatus' => $order->order_status,
                'order' => $this->serializeCustomerOrder($order),
            ],
        ], $result['duplicate'] ? 200 : 201);
    }

    public function cancel(Request $request, string $id): JsonResponse
    {
        $order = Order::query()
            ->with('items')
            ->where('_id', $id)
            ->where('user_id', $request->user()->id)
            ->first();

        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        if (! in_array($order->order_status, ['new', 'pending', 'confirmed'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'This order can no longer be cancelled.',
            ], 422);
        }

        $order->update(['order_status' => 'cancelled']);

        foreach ($order->items as $item) {
            if ($item->product_id) {
                Product::where('_id', $item->product_id)->increment('stock_quantity', (int) $item->quantity);
                ProductVariant::where('product_id', $item->product_id)
                    ->where('size', $item->selected_size)
                    ->where('colour_name', $item->selected_colour)
                    ->increment('stock_quantity', (int) $item->quantity);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Order cancelled successfully.',
        ]);
    }
}
