<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

class ProductVariant extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'product_variants';

    protected $fillable = [
        'product_id',
        'size',
        'colour_name',
        'colour_hex',
        'stock_quantity',
        'is_available',
    ];

    protected function casts(): array
    {
        return [
            'stock_quantity' => 'integer',
            'is_available' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id', '_id');
    }
}
