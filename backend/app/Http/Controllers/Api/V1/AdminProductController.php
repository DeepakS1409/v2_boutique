<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class AdminProductController extends Controller
{
    private function serializeAdminProduct(Product $product): array
    {
        $orderedImages = $product->images->sortBy('image_position')->values();
        $photo1 = $orderedImages->firstWhere('image_position', 1)?->image_url
            ?? $orderedImages->get(0)?->image_url
            ?? '';
        $photo2 = $orderedImages->firstWhere('image_position', 2)?->image_url
            ?? $orderedImages->get(1)?->image_url
            ?? $photo1;

        $activeVariants = $product->variants->filter(fn (ProductVariant $v) => (bool) $v->is_available)->values();
        $preservedRemovedVariants = $product->variants
            ->filter(fn (ProductVariant $v) => ! $v->is_available && (int) $v->stock_quantity > 0)
            ->values();

        $sizeStocks = $activeVariants->map(fn (ProductVariant $v) => [
            'size' => (string) $v->size,
            'stock' => max(0, (int) $v->stock_quantity),
            'available' => (int) $v->stock_quantity > 0,
        ])->values();

        $primaryColour = $product->primary_colour
            ?? $activeVariants->first()?->colour_name
            ?? $product->variants->first()?->colour_name
            ?? 'Sand';

        $primaryColourHex = $product->primary_colour_hex
            ?? $activeVariants->first()?->colour_hex
            ?? $product->variants->first()?->colour_hex
            ?? '#D8CBB8';

        $totalStock = $sizeStocks->isNotEmpty()
            ? (int) $sizeStocks->sum('stock')
            : max(0, (int) $product->stock_quantity);

        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'category' => $product->category?->name ?? 'Outerwear',
            'description' => $product->description ?? '',
            'sellingPrice' => (float) $product->selling_price,
            'originalPrice' => $product->original_price !== null ? (float) $product->original_price : null,
            'stock' => $totalStock,
            'primaryColour' => $primaryColour,
            'primaryColourHex' => $primaryColourHex,
            'sizes' => $sizeStocks->pluck('size')->values(),
            'sizeStocks' => $sizeStocks,
            'preservedSizes' => $preservedRemovedVariants->map(fn (ProductVariant $v) => [
                'size' => (string) $v->size,
                'stock' => (int) $v->stock_quantity,
            ])->values(),
            'colours' => [$primaryColour],
            'status' => $product->status === 'draft' ? 'draft' : 'active',
            'images' => [$photo1, $photo2],
        ];
    }

    private function resolveCategoryId(string $categoryName): string
    {
        $trimmed = trim($categoryName) ?: 'Outerwear';
        $category = Category::query()
            ->where('name', $trimmed)
            ->orWhere('slug', Str::slug($trimmed))
            ->first();

        if (! $category) {
            $category = Category::create([
                'name' => $trimmed,
                'slug' => Str::slug($trimmed) ?: 'category-'.Str::random(4),
                'description' => $trimmed,
                'status' => 'active',
                'is_active' => true,
            ]);
        }

        return (string) $category->id;
    }

    private function uniqueSlug(string $name, ?string $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'product';
        $slug = $base;
        $counter = 2;

        while (
            Product::query()
                ->where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('_id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    private function syncProductImages(Product $product, array $images): void
    {
        $positions = [1 => (string) ($images[0] ?? ''), 2 => (string) ($images[1] ?? ($images[0] ?? ''))];
        foreach ($positions as $pos => $url) {
            $existing = ProductImage::query()
                ->where('product_id', $product->id)
                ->where('image_position', $pos)
                ->first();

            if ($existing) {
                $existing->update(['image_url' => $url]);
            } else {
                ProductImage::create([
                    'product_id' => $product->id,
                    'image_url' => $url,
                    'image_position' => $pos,
                    'created_at' => now(),
                ]);
            }
        }
    }

    private function syncVariantsAndTotalStock(
        Product $product,
        array $sizeStocks,
        string $primaryColour,
        string $primaryColourHex,
        int $fallbackStock
    ): int {
        $normalized = [];
        foreach ($sizeStocks as $entry) {
            $sizeLabel = trim((string) ($entry['size'] ?? ''));
            if ($sizeLabel === '' || isset($normalized[$sizeLabel])) {
                continue;
            }
            $normalized[$sizeLabel] = max(0, (int) ($entry['stock'] ?? 0));
        }

        $existingVariants = ProductVariant::query()
            ->where('product_id', $product->id)
            ->get();

        if (empty($normalized)) {
            // Product without size variants: archive any existing size variants safely without deleting stock > 0
            foreach ($existingVariants as $variant) {
                if ((int) $variant->stock_quantity > 0) {
                    $variant->update(['is_available' => false]);
                } else {
                    $variant->delete();
                }
            }

            $totalStock = max(0, $fallbackStock);
            $product->update([
                'stock_quantity' => $totalStock,
                'primary_colour' => $primaryColour,
                'primary_colour_hex' => $primaryColourHex,
            ]);

            return $totalStock;
        }

        $selectedSizes = array_keys($normalized);

        foreach ($existingVariants as $variant) {
            if (! in_array((string) $variant->size, $selectedSizes, true)) {
                // Never silently delete inventory data for a removed size with existing stock
                if ((int) $variant->stock_quantity > 0) {
                    $variant->update(['is_available' => false]);
                } else {
                    $variant->delete();
                }
            }
        }

        $totalStock = 0;
        foreach ($normalized as $sizeLabel => $qty) {
            $totalStock += $qty;
            $existing = $existingVariants->first(fn (ProductVariant $v) => (string) $v->size === $sizeLabel);

            if ($existing) {
                $existing->update([
                    'colour_name' => $primaryColour,
                    'colour_hex' => $primaryColourHex,
                    'stock_quantity' => $qty,
                    'is_available' => true,
                ]);
            } else {
                ProductVariant::create([
                    'product_id' => $product->id,
                    'size' => $sizeLabel,
                    'colour_name' => $primaryColour,
                    'colour_hex' => $primaryColourHex,
                    'stock_quantity' => $qty,
                    'is_available' => true,
                ]);
            }
        }

        $product->update([
            'stock_quantity' => $totalStock,
            'primary_colour' => $primaryColour,
            'primary_colour_hex' => $primaryColourHex,
        ]);

        return $totalStock;
    }

    public function index(): JsonResponse
    {
        $products = Product::query()
            ->with(['category', 'images', 'variants'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $products->map(fn (Product $p) => $this->serializeAdminProduct($p))->values(),
        ]);
    }

    public function categories(): JsonResponse
    {
        $categories = Category::query()->orderBy('name')->get();

        return response()->json([
            'success' => true,
            'data' => $categories->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'description' => $c->description ?? '',
                'status' => $c->status === 'archived' ? 'archived' : 'active',
            ])->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'sellingPrice' => ['required', 'numeric', 'min:1'],
            'originalPrice' => ['nullable', 'numeric', 'min:0'],
            'primaryColour' => ['required', 'string', 'max:80'],
            'primaryColourHex' => ['nullable', 'string', 'max:20'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'sizeStocks' => ['nullable', 'array'],
            'sizeStocks.*.size' => ['required_with:sizeStocks', 'string', 'max:50'],
            'sizeStocks.*.stock' => ['required_with:sizeStocks', 'integer', 'min:0'],
            'status' => ['required', 'string', 'in:active,draft'],
            'images' => ['required', 'array', 'size:2'],
            'images.*' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please check the product details.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $name = trim((string) $request->input('name'));
        $primaryColour = trim((string) $request->input('primaryColour'));
        $primaryColourHex = trim((string) ($request->input('primaryColourHex') ?: '#D8CBB8'));
        $sizeStocks = $request->input('sizeStocks', []);
        $fallbackStock = max(0, (int) $request->input('stock', 0));

        $product = Product::create([
            'name' => $name,
            'slug' => $this->uniqueSlug($name),
            'description' => trim((string) ($request->input('description') ?: 'Luxury handcrafted garment.')),
            'category_id' => $this->resolveCategoryId((string) $request->input('category')),
            'selling_price' => (float) $request->input('sellingPrice'),
            'original_price' => $request->filled('originalPrice') ? (float) $request->input('originalPrice') : null,
            'stock_quantity' => $fallbackStock,
            'primary_colour' => $primaryColour,
            'primary_colour_hex' => $primaryColourHex,
            'status' => (string) $request->input('status'),
            'is_featured' => false,
            'tags' => ['New Arrivals'],
        ]);

        $this->syncProductImages($product, $request->input('images'));
        $this->syncVariantsAndTotalStock($product, $sizeStocks, $primaryColour, $primaryColourHex, $fallbackStock);

        $product->load(['category', 'images', 'variants']);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully.',
            'data' => $this->serializeAdminProduct($product),
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::query()->with(['category', 'images', 'variants'])->find($id);
        if (! $product) {
            return response()->json(['success' => false, 'message' => 'Product not found.'], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'sellingPrice' => ['required', 'numeric', 'min:1'],
            'originalPrice' => ['nullable', 'numeric', 'min:0'],
            'primaryColour' => ['required', 'string', 'max:80'],
            'primaryColourHex' => ['nullable', 'string', 'max:20'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'sizeStocks' => ['nullable', 'array'],
            'sizeStocks.*.size' => ['required_with:sizeStocks', 'string', 'max:50'],
            'sizeStocks.*.stock' => ['required_with:sizeStocks', 'integer', 'min:0'],
            'status' => ['required', 'string', 'in:active,draft'],
            'images' => ['required', 'array', 'size:2'],
            'images.*' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please check the product details.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $name = trim((string) $request->input('name'));
        $primaryColour = trim((string) $request->input('primaryColour'));
        $primaryColourHex = trim((string) ($request->input('primaryColourHex') ?: '#D8CBB8'));
        $sizeStocks = $request->input('sizeStocks', []);
        $fallbackStock = max(0, (int) $request->input('stock', 0));

        $product->update([
            'name' => $name,
            'slug' => $this->uniqueSlug($name, $product->id),
            'description' => trim((string) ($request->input('description') ?: $product->description)),
            'category_id' => $this->resolveCategoryId((string) $request->input('category')),
            'selling_price' => (float) $request->input('sellingPrice'),
            'original_price' => $request->filled('originalPrice') ? (float) $request->input('originalPrice') : null,
            'primary_colour' => $primaryColour,
            'primary_colour_hex' => $primaryColourHex,
            'status' => (string) $request->input('status'),
        ]);

        $this->syncProductImages($product, $request->input('images'));
        $this->syncVariantsAndTotalStock($product, $sizeStocks, $primaryColour, $primaryColourHex, $fallbackStock);

        $product->load(['category', 'images', 'variants']);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => $this->serializeAdminProduct($product),
        ]);
    }

    public function updateStock(Request $request, string $id): JsonResponse
    {
        $product = Product::query()->with(['category', 'images', 'variants'])->find($id);
        if (! $product) {
            return response()->json(['success' => false, 'message' => 'Product not found.'], 404);
        }

        $validator = Validator::make($request->all(), [
            'stock' => ['nullable', 'integer', 'min:0'],
            'sizeStocks' => ['nullable', 'array'],
            'sizeStocks.*.size' => ['required_with:sizeStocks', 'string', 'max:50'],
            'sizeStocks.*.stock' => ['required_with:sizeStocks', 'integer', 'min:0'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Stock quantities cannot be negative.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $primaryColour = $product->primary_colour
            ?? $product->variants->first()?->colour_name
            ?? 'Sand';
        $primaryColourHex = $product->primary_colour_hex
            ?? $product->variants->first()?->colour_hex
            ?? '#D8CBB8';

        if ($request->has('sizeStocks')) {
            $this->syncVariantsAndTotalStock(
                $product,
                $request->input('sizeStocks', []),
                $primaryColour,
                $primaryColourHex,
                max(0, (int) $request->input('stock', $product->stock_quantity))
            );
        } else {
            $nextStock = max(0, (int) $request->input('stock', 0));
            $product->update(['stock_quantity' => $nextStock]);
        }

        $product->load(['category', 'images', 'variants']);

        return response()->json([
            'success' => true,
            'message' => 'Inventory updated successfully.',
            'data' => $this->serializeAdminProduct($product),
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $product = Product::query()->find($id);
        if (! $product) {
            return response()->json(['success' => false, 'message' => 'Product not found.'], 404);
        }

        ProductImage::query()->where('product_id', $product->id)->delete();
        ProductVariant::query()->where('product_id', $product->id)->delete();
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted.',
        ]);
    }
}
