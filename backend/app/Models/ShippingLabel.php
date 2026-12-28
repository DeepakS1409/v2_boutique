<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

class ShippingLabel extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'shipping_labels';

    protected $fillable = [
        'order_id',
        'order_number',
        'label_code',
        'invoice_number',
        'generated_count',
        'last_generated_at',
        'generated_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'generated_count' => 'integer',
            'last_generated_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'order_id', '_id');
    }
}
