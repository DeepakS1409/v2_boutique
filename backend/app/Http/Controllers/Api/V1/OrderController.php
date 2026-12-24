<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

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
            'createdAt' => $order->created_at?->toIso8601String(),
            'items' => $order->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'productId' => $item->product_id,
                'productNameSnapshot' => $item->product_name_snapshot,
                'productImageSnapshot' => $item->product_image_snapshot,
                'selectedSize' => $item->selected_size,
                'selectedColour' => $item->selected_colour,
                'quantity' => (int) $item->quantity,
                'unitPrice' => (float) $item->unit_price,
                'lineTotal' => (float) $item->line_total,
            ])->values(),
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
            'paymentMethod' => ['required', 'string', 'in:cod,razorpay'],
            'idempotencyKey' => ['required', 'string', 'max:120'],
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
        $paymentMethod = (string) $request->input('paymentMethod');

        // Idempotency guard: prevent duplicate orders on repeated clicks
        $existing = Order::query()
            ->where('idempotency_key', $idempotencyKey)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'data' => [
                    'orderId' => $existing->id,
                    'orderNumber' => $existing->order_number,
                    'totalAmount' => (float) $existing->total_amount,
                    'paymentMethod' => $existing->payment_method,
                ],
            ], 200);
        }

        if ($paymentMethod === 'razorpay') {
            return response()->json([
                'success' => false,
                'message' => 'Online Razorpay checkout requires merchant keys on the server. Please select Cash on Delivery.',
            ], 422);
        }

        $resolvedItems = [];
        $subtotal = 0.0;

        foreach ($request->input('items') as $line) {
            $productId = (string) $line['product_id'];
            $slug = isset($line['slug']) ? (string) $line['slug'] : null;
            $qty = (int) $line['quantity'];
            $size = (string) $line['size'];
            $colour = (string) $line['colour'];

            $product = Product::query()
                ->with(['images', 'variants'])
                ->where('status', 'active')
                ->find($productId);

            if (! $product && $slug) {
                $product = Product::query()
                    ->with(['images', 'variants'])
                    ->where('status', 'active')
                    ->where('slug', $slug)
                    ->first();
            }

            if (! $product) {
                return response()->json([
                    'success' => false,
                    'message' => 'One of the selected outfits is no longer available.',
                ], 422);
            }

            if ((int) $product->stock_quantity < $qty) {
                return response()->json([
                    'success' => false,
                    'message' => "Only {$product->stock_quantity} left for \"{$product->name}\".",
                ], 422);
            }

            $variant = ProductVariant::query()
                ->where('product_id', $product->id)
                ->where('size', $size)
                ->where('colour_name', $colour)
                ->first();

            if ($variant && (! $variant->is_available || (int) $variant->stock_quantity < $qty)) {
                return response()->json([
                    'success' => false,
                    'message' => "Selected size or colour for \"{$product->name}\" is out of stock.",
                ], 422);
            }

            $unitPrice = (float) $product->selling_price;
            $lineTotal = $unitPrice * $qty;
            $subtotal += $lineTotal;

            $firstImage = $product->images->sortBy('image_position')->first()?->image_url ?? '';

            $resolvedItems[] = [
                'product' => $product,
                'variant' => $variant,
                'size' => $size,
                'colour' => $colour,
                'quantity' => $qty,
                'unitPrice' => $unitPrice,
                'lineTotal' => $lineTotal,
                'image' => $firstImage,
            ];
        }

        $deliveryCharge = $subtotal >= 1500 ? 0.0 : 25.0;
        $totalAmount = $subtotal + $deliveryCharge;
        $orderNumber = 'V2-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));

        $order = Order::create([
            'order_number' => $orderNumber,
            'user_id' => $user->id,
            'delivery_address_snapshot' => $request->input('address'),
            'subtotal' => $subtotal,
            'delivery_charge' => $deliveryCharge,
            'discount' => 0.0,
            'total_amount' => $totalAmount,
            'payment_method' => 'cod',
            'payment_status' => 'cod_pending',
            'order_status' => 'pending',
            'idempotency_key' => $idempotencyKey,
        ]);

        foreach ($resolvedItems as $entry) {
            /** @var Product $product */
            $product = $entry['product'];
            /** @var ProductVariant|null $variant */
            $variant = $entry['variant'];

            OrderItem::create([
                'order_id' => $order->id,
                'product_id' => $product->id,
                'product_name_snapshot' => $product->name,
                'product_image_snapshot' => $entry['image'],
                'selected_size' => $entry['size'],
                'selected_colour' => $entry['colour'],
                'quantity' => $entry['quantity'],
                'unit_price' => $entry['unitPrice'],
                'line_total' => $entry['lineTotal'],
                'created_at' => now(),
            ]);

            $product->decrement('stock_quantity', $entry['quantity']);
            if ($variant) {
                $variant->decrement('stock_quantity', $entry['quantity']);
            }
        }

        Payment::create([
            'order_id' => $order->id,
            'payment_provider' => 'cod',
            'amount' => $totalAmount,
            'status' => 'cod_pending',
            'created_at' => now(),
        ]);

        // Clear persisted customer cart after successful order creation
        $user->cartItems()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Order placed successfully.',
            'data' => [
                'orderId' => $order->id,
                'orderNumber' => $order->order_number,
                'totalAmount' => (float) $order->total_amount,
                'paymentMethod' => $order->payment_method,
            ],
        ], 201);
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

        if (! in_array($order->order_status, ['pending', 'confirmed'], true)) {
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
