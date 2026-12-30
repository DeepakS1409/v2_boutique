<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class VisitorPageView extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'visitor_page_views';

    protected $fillable = [
        'visitor_id',
        'date_ist',
        'month_ist',
        'viewed_at',
        'path',
        'page_title',
        'is_product_page',
        'product_slug',
        'product_name',
        'source_category',
        'device_category',
    ];

    protected function casts(): array
    {
        return [
            'viewed_at' => 'datetime',
            'is_product_page' => 'boolean',
        ];
    }
}
