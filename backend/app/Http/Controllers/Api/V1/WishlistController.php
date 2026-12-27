<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\WishlistItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = (string) $request->user()->id;

        $items = WishlistItem::query()
            ->where('user_id', $userId)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $items->map(fn (WishlistItem $item) => (string) $item->product_id)->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'productId' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid product.',
            ], 422);
        }

        $productId = trim((string) $request->input('productId'));
        if (! Product::query()->where('_id', $productId)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found.',
            ], 404);
        }

        $userId = (string) $request->user()->id;

        WishlistItem::firstOrCreate(
            [
                'user_id' => $userId,
                'product_id' => $productId,
            ],
            [
                'created_at' => now(),
            ]
        );

        return $this->index($request);
    }

    public function destroy(Request $request, string $productId): JsonResponse
    {
        $userId = (string) $request->user()->id;

        WishlistItem::query()
            ->where('user_id', $userId)
            ->where('product_id', $productId)
            ->delete();

        return $this->index($request);
    }

    public function clear(Request $request): JsonResponse
    {
        $userId = (string) $request->user()->id;

        WishlistItem::query()
            ->where('user_id', $userId)
            ->delete();

        return response()->json([
            'success' => true,
            'data' => [],
        ]);
    }
}
