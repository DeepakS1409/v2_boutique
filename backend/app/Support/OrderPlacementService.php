<?php

namespace App\Support;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Str;

class OrderPlacementService
{
    /**
     * Validate products/variants, compute server-side prices, persist Order + OrderItems
     * (with product_image_snapshot) + Payment, and decrement stock.
     *
     * @return array{order: Order, duplicate: bool}|array{error: string, status: int}
     */
    public static function placeOrder(
        User $customer,
        array $addressSnapshot,
        array $rawItems,
        string $paymentMethod,
        string $idempotencyKey,
        bool $clearCustomerCart = true
    ): array {
        $existing = Order::query()
            ->with(['items', 'user'])
            ->where('idempotency_key', $idempotencyKey)
            ->where('user_id', $customer->id)
            ->first();

        if ($existing) {
            return ['order' => $existing, 'duplicate' => true];
        }

        $resolvedItems = [];
        $subtotal = 0.0;

        foreach ($rawItems as $line) {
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
                return [
                    'error' => 'One of the selected outfits is no longer available.',
                    'status' => 422,
                ];
            }

            $activeVariants = ProductVariant::query()
                ->where('product_id', $product->id)
                ->where('is_available', true)
                ->get();

            $hasVariants = $activeVariants->isNotEmpty();

            $variant = null;
            if ($hasVariants) {
                $variant = $activeVariants->first(
                    fn (ProductVariant $v) => $v->size === $size && strcasecmp((string) $v->colour_name, $colour) === 0
                ) ?? $activeVariants->first(fn (ProductVariant $v) => $v->size === $size);

                if (! $variant || (int) $variant->stock_quantity <= 0) {
                    return [
                        'error' => "Selected size \"{$size}\" for \"{$product->name}\" is out of stock.",
                        'status' => 422,
                    ];
                }

                if ((int) $variant->stock_quantity < $qty) {
                    return [
                        'error' => "Only {$variant->stock_quantity} left in size {$size} for \"{$product->name}\".",
                        'status' => 422,
                    ];
                }
            } elseif ((int) $product->stock_quantity < $qty) {
                return [
                    'error' => "Only {$product->stock_quantity} left for \"{$product->name}\".",
                    'status' => 422,
                ];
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

        $deliveryCharge = $subtotal > 0 ? (float) config('store.delivery_charge', 55.0) : 0.0;
        $totalAmount = $subtotal + $deliveryCharge;
        $placedAt = now();
        $estimatedDeliveryDate = $placedAt
            ->copy()
            ->addDays((int) config('store.estimated_delivery_days', 7))
            ->startOfDay();
        $orderNumber = 'V2-'.$placedAt->format('Ymd').'-'.strtoupper(Str::random(6));

        $order = Order::create([
            'order_number' => $orderNumber,
            'user_id' => $customer->id,
            'delivery_address_snapshot' => $addressSnapshot,
            'subtotal' => $subtotal,
            'delivery_charge' => $deliveryCharge,
            'discount' => 0.0,
            'total_amount' => $totalAmount,
            'payment_method' => $paymentMethod,
            'payment_status' => $paymentMethod === 'whatsapp'
                ? 'pending'
                : ($paymentMethod === 'cod' ? 'cod_pending' : 'paid'),
            'order_status' => 'new',
            'estimated_delivery_date' => $estimatedDeliveryDate,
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

            if ($variant) {
                $nextVariantStock = max(0, (int) $variant->stock_quantity - $entry['quantity']);
                $variant->update(['stock_quantity' => $nextVariantStock]);

                $totalActiveStock = (int) ProductVariant::query()
                    ->where('product_id', $product->id)
                    ->where('is_available', true)
                    ->sum('stock_quantity');

                $product->update(['stock_quantity' => max(0, $totalActiveStock)]);
            } else {
                $nextProductStock = max(0, (int) $product->stock_quantity - $entry['quantity']);
                $product->update(['stock_quantity' => $nextProductStock]);
            }
        }

        Payment::create([
            'order_id' => $order->id,
            'payment_provider' => $paymentMethod,
            'amount' => $totalAmount,
            'status' => $paymentMethod === 'whatsapp'
                ? 'created'
                : ($paymentMethod === 'cod' ? 'cod_pending' : 'captured'),
            'created_at' => now(),
        ]);

        if ($clearCustomerCart) {
            $customer->cartItems()->delete();
        }

        return [
            'order' => $order->fresh(['items', 'user']),
            'duplicate' => false,
        ];
    }
}
