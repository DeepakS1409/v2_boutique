<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class StoreSetting extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'store_settings';

    protected $fillable = [
        'key',
        'store_name',
        'store_description',
        'contact_email',
        'contact_phone',
        'show_featured_collections',
        'show_discounts',
        'low_stock_threshold',
    ];

    protected function casts(): array
    {
        return [
            'show_featured_collections' => 'boolean',
            'show_discounts' => 'boolean',
            'low_stock_threshold' => 'integer',
        ];
    }
}
