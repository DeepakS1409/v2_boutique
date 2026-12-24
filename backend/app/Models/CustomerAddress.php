<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

class CustomerAddress extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'customer_addresses';

    protected $fillable = [
        'user_id',
        'full_name',
        'mobile_number',
        'house_flat',
        'street',
        'area',
        'city',
        'state',
        'pin_code',
        'country',
        'landmark',
        'is_default',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', '_id');
    }
}
