<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class VisitorDaily extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'visitor_daily';

    protected $fillable = [
        'visitor_id',
        'date_ist',
        'month_ist',
        'first_seen_at',
        'last_seen_at',
        'source_category',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'referrer_host',
        'device_category',
        'country',
        'city',
        'page_views_count',
    ];

    protected function casts(): array
    {
        return [
            'first_seen_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'page_views_count' => 'integer',
        ];
    }
}
