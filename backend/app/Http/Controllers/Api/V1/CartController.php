<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CartController extends Controller
{
    private function serializeCartItem(CartItem $item): array
    {
        $product = $item->product;
        $firstImage = $product?->images?->sortBy('image_position')->first()?->image_url ?? '';
        return [
            'productId' => (string) $item->product_id,
            'slug' => $product?->slug ?? '',
            'name' => $product?->name ?? 'Product',
            'price' => $product ? (float) $product->selling_price : null,
            'image' => $firstImage,
            'size' => $item->size,
            'colour' => $item->colour,
            'quantity' => (int) $item->quantity,
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $items = CartItem::query()
            ->with('product.images')
            ->where('user_id', $request->user()->id)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $items->map(fn (CartItem $item) => $this->serializeCartItem($item))->values(),
        ]);
    }

    public function merge(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'items' => ['required', 'array'],
            'items.*.productId' => ['required', 'string'],
            'items.*.size' => ['required', 'string', 'max:50'],
            'items.*.colour' => ['required', 'string', 'max:80'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid cart items.',
            ], 422);
        }

        $userId = $request->user()->id;

        foreach ($request->input('items') as $entry) {
            $productId = (string) $entry['productId'];
            if (! Product::where('_id', $productId)->exists() && isset($entry['slug'])) {
                $bySlug = Product::where('slug', (string) $entry['slug'])->first();
                if ($bySlug) {
                    $productId = $bySlug->id;
                }
            }

            $existing = CartItem::query()
                ->where('user_id', $userId)
                ->where('product_id', $productId)
                ->where('size', (string) $entry['size'])
                ->where('colour', (string) $entry['colour'])
                ->first();

            $qty = min(10, max(1, (int) $entry['quantity']));
            if ($existing) {
                $existing->update(['quantity' => min(10, max((int) $existing->quantity, $qty))]);
            } else {
                CartItem::create([
                    'user_id' => $userId,
                    'product_id' => $productId,
                    'size' => (string) $entry['size'],
                    'colour' => (string) $entry['colour'],
                    'quantity' => $qty,
                ]);
            }
        }

        return $this->index($request);
    }

    public function upsertItem(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'productId' => ['required', 'string'],
            'size' => ['required', 'string', 'max:50'],
            'colour' => ['required', 'string', 'max:80'],
            'quantity' => ['required', 'integer', 'min:1', 'max:10'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid cart item.',
            ], 422);
        }

        $userId = $request->user()->id;
        $productId = (string) $request->input('productId');

        CartItem::updateOrCreate(
            [
                'user_id' => $userId,
                'product_id' => $productId,
                'size' => (string) $request->input('size'),
                'colour' => (string) $request->input('colour'),
            ],
            [
                'quantity' => (int) $request->input('quantity'),
            ]
        );

        return response()->json(['success' => true]);
    }

    public function removeItem(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        CartItem::query()
            ->where('user_id', $userId)
            ->where('product_id', (string) $request->input('productId'))
            ->where('size', (string) $request->input('size'))
            ->where('colour', (string) $request->input('colour'))
            ->delete();

        return response()->json(['success' => true]);
    }

    public function clear(Request $request): JsonResponse
    {
        CartItem::query()->where('user_id', $request->user()->id)->delete();

        return response()->json(['success' => true]);
    }
}
