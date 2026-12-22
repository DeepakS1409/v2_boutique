<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $sellingPrice = (float) $this->selling_price;
        $originalPrice = $this->original_price !== null ? (float) $this->original_price : null;
        $discountPercent = ($originalPrice !== null && $originalPrice > $sellingPrice)
            ? (int) round((($originalPrice - $sellingPrice) / $originalPrice) * 100)
            : null;

        $orderedImages = $this->images->sortBy('image_position')->values();
        $photo1 = $orderedImages->firstWhere('image_position', 1)?->image_url
            ?? $orderedImages->get(0)?->image_url;
        $photo2 = $orderedImages->firstWhere('image_position', 2)?->image_url
            ?? $orderedImages->get(1)?->image_url;

        $variants = $this->variants;
        $sizeMap = [];
        $colourMap = [];

        foreach ($variants as $variant) {
            $available = $variant->is_available && $variant->stock_quantity > 0;
            $sizeMap[$variant->size] = ($sizeMap[$variant->size] ?? false) || $available;

            if (!isset($colourMap[$variant->colour_name])) {
                $colourMap[$variant->colour_name] = [
                    'name' => $variant->colour_name,
                    'hex' => $variant->colour_hex,
                    'available' => $available,
                ];
            } else {
                $colourMap[$variant->colour_name]['available'] =
                    $colourMap[$variant->colour_name]['available'] || $available;
            }
        }

        $sizes = collect($sizeMap)->map(fn (bool $available, string $label) => [
            'label' => $label,
            'available' => $available,
        ])->values();

        $colours = collect($colourMap)->values();

        $inStock = $this->stock_quantity > 0;
        $stockLabel = ! $inStock
            ? 'Out of stock'
            : ($this->stock_quantity <= 5 ? "Only {$this->stock_quantity} left" : 'In stock');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'selling_price' => $sellingPrice,
            'original_price' => $originalPrice,
            'discount_percent' => $discountPercent,
            'currency' => 'USD',
            'stock_quantity' => $this->stock_quantity,
            'in_stock' => $inStock,
            'stock_label' => $stockLabel,
            'is_featured' => (bool) $this->is_featured,
            'material' => $this->material,
            'badge' => $this->badge ?? ($discountPercent ? "{$discountPercent}% Off" : null),
            'edition_code' => $this->edition_code,
            'collection_tag' => $this->collection_tag,
            'silhouette_note' => $this->silhouette_note,
            'tags' => $this->tags ?? [],
            'images' => $orderedImages->map(fn ($img) => [
                'position' => $img->image_position,
                'url' => $img->image_url,
            ])->values(),
            'primary_image' => $photo1,
            'secondary_image' => $photo2,
            'sizes' => $sizes,
            'colours' => $colours,
            'variants' => $variants->map(fn ($v) => [
                'id' => $v->id,
                'size' => $v->size,
                'colour_name' => $v->colour_name,
                'colour_hex' => $v->colour_hex,
                'stock_quantity' => $v->stock_quantity,
                'is_available' => (bool) ($v->is_available && $v->stock_quantity > 0),
            ])->values(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
