<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use MongoDB\Laravel\Eloquent\Model;

class Product extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'products';

    protected $fillable = [
        'name',
        'slug',
        'description',
        'category_id',
        'selling_price',
        'original_price',
        'stock_quantity',
        'primary_colour',
        'primary_colour_hex',
        'status',
        'is_featured',
        'material',
        'badge',
        'edition_code',
        'collection_tag',
        'silhouette_note',
        'tags',
    ];

    protected function casts(): array
    {
        return [
            'selling_price' => 'float',
            'original_price' => 'float',
            'stock_quantity' => 'integer',
            'is_featured' => 'boolean',
            'tags' => 'array',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id', '_id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class, 'product_id', '_id')->orderBy('image_position');
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class, 'product_id', '_id');
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'product_id', '_id');
    }
}
