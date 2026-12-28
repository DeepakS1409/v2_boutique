<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use MongoDB\Laravel\Eloquent\Model;

class Order extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'orders';

    protected $fillable = [
        'order_number',
        'user_id',
        'delivery_address_snapshot',
        'subtotal',
        'delivery_charge',
        'discount',
        'total_amount',
        'payment_method',
        'payment_status',
        'order_status',
        'estimated_delivery_date',
        'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'delivery_address_snapshot' => 'array',
            'subtotal' => 'float',
            'delivery_charge' => 'float',
            'discount' => 'float',
            'total_amount' => 'float',
            'estimated_delivery_date' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', '_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class, 'order_id', '_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'order_id', '_id');
    }
}
