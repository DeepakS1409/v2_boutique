<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ProductIndexRequest;
use App\Http\Resources\Api\V1\ProductResource;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use MongoDB\Laravel\Eloquent\Builder;

class ProductController extends Controller
{
    private function activeProductQuery(): Builder
    {
        $activeCategoryIds = Category::query()
            ->where('status', 'active')
            ->where('is_active', true)
            ->pluck('_id')
            ->map(fn ($id) => (string) $id)
            ->all();

        $twoImageProductIds = ProductImage::query()
            ->get(['product_id'])
            ->groupBy('product_id')
            ->filter(fn ($group) => $group->count() === 2)
            ->keys()
            ->map(fn ($id) => (string) $id)
            ->all();

        return Product::query()
            ->with(['category', 'images', 'variants'])
            ->where('status', 'active')
            ->where('stock_quantity', '>', 0)
            ->whereIn('category_id', $activeCategoryIds)
            ->whereIn('_id', $twoImageProductIds);
    }

    private function applyFilters(Builder $query, array $validated): void
    {
        if (! empty($validated['category'])) {
            $category = trim($validated['category']);
            if ($category === 'New Arrivals' || $category === 'Best Sellers') {
                $query->where('tags', $category);
            } else {
                $matchingCategoryIds = Category::query()
                    ->where('status', 'active')
                    ->where('is_active', true)
                    ->where(function ($q) use ($category) {
                        $q->where('slug', $category)->orWhere('name', $category);
                    })
                    ->pluck('_id')
                    ->map(fn ($id) => (string) $id)
                    ->all();

                $query->whereIn('category_id', $matchingCategoryIds);
            }
        }

        if (! empty($validated['q'])) {
            $term = trim($validated['q']);
            if ($term !== '') {
                $query->where(function ($sub) use ($term) {
                    $sub->where('name', 'like', "%{$term}%")
                        ->orWhere('description', 'like', "%{$term}%")
                        ->orWhere('material', 'like', "%{$term}%")
                        ->orWhere('tags', 'like', "%{$term}%");
                });
            }
        }

        if (isset($validated['min_price'])) {
            $query->where('selling_price', '>=', (float) $validated['min_price']);
        }

        if (isset($validated['max_price'])) {
            $query->where('selling_price', '<=', (float) $validated['max_price']);
        }

        if (array_key_exists('featured', $validated)) {
            $query->where('is_featured', filter_var($validated['featured'], FILTER_VALIDATE_BOOLEAN));
        }

        if (! empty($validated['in_stock'])) {
            $query->where('stock_quantity', '>', 0);
        }

        if (! empty($validated['size'])) {
            $size = trim($validated['size']);
            $sizeProductIds = ProductVariant::query()
                ->where('size', $size)
                ->where('is_available', true)
                ->where('stock_quantity', '>', 0)
                ->pluck('product_id')
                ->unique()
                ->map(fn ($id) => (string) $id)
                ->all();

            $query->whereIn('_id', $sizeProductIds);
        }

        if (! empty($validated['colour'])) {
            $colour = trim($validated['colour']);
            $colourProductIds = ProductVariant::query()
                ->where('colour_name', $colour)
                ->where('is_available', true)
                ->where('stock_quantity', '>', 0)
                ->pluck('product_id')
                ->unique()
                ->map(fn ($id) => (string) $id)
                ->all();

            $query->whereIn('_id', $colourProductIds);
        }

        $sort = $validated['sort'] ?? 'recommended';
        match ($sort) {
            'newest' => $query->orderByDesc('created_at'),
            'price_asc' => $query->orderBy('selling_price'),
            'price_desc' => $query->orderByDesc('selling_price'),
            default => $query->orderByDesc('is_featured')->orderByDesc('created_at'),
        };
    }

    public function index(ProductIndexRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $perPage = (int) ($validated['per_page'] ?? 12);

        $query = $this->activeProductQuery();
        $this->applyFilters($query, $validated);

        $paginator = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => ProductResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function featured(Request $request): JsonResponse
    {
        $limit = min(12, max(1, (int) $request->query('limit', 4)));

        $products = $this->activeProductQuery()
            ->where('is_featured', true)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'success' => true,
            'data' => ProductResource::collection($products),
        ]);
    }

    public function search(ProductIndexRequest $request): JsonResponse
    {
        return $this->index($request);
    }

    public function show(string $slug): JsonResponse
    {
        $product = $this->activeProductQuery()
            ->where('slug', $slug)
            ->first();

        if (! $product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => new ProductResource($product),
        ]);
    }
}
