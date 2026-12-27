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
            $qty = max(0, (int) $variant->stock_quantity);
            $available = (bool) $variant->is_available && $qty > 0;
            $sizeLabel = (string) $variant->size;

            if (! isset($sizeMap[$sizeLabel])) {
                $sizeMap[$sizeLabel] = [
                    'label' => $sizeLabel,
                    'available' => $available,
                    'stock_quantity' => $variant->is_available ? $qty : 0,
                ];
            } else {
                $sizeMap[$sizeLabel]['available'] = $sizeMap[$sizeLabel]['available'] || $available;
                if ($variant->is_available) {
                    $sizeMap[$sizeLabel]['stock_quantity'] += $qty;
                }
            }

            if (! isset($colourMap[$variant->colour_name])) {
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

        if ($this->primary_colour && ! isset($colourMap[$this->primary_colour])) {
            $colourMap[$this->primary_colour] = [
                'name' => $this->primary_colour,
                'hex' => $this->primary_colour_hex ?: '#D8CBB8',
                'available' => (int) $this->stock_quantity > 0,
            ];
        }

        $sizes = collect($sizeMap)->values();
        $colours = collect($colourMap)->values();

        $primaryColour = $this->primary_colour
            ?? $colours->firstWhere('available', true)['name']
            ?? $colours->first()['name']
            ?? null;
        $primaryColourHex = $this->primary_colour_hex
            ?? $colours->firstWhere('available', true)['hex']
            ?? $colours->first()['hex']
            ?? '#D8CBB8';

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
            'primary_colour' => $primaryColour,
            'primary_colour_hex' => $primaryColourHex,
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
