<?php

return [
    'delivery_charge' => (float) env('STORE_DELIVERY_CHARGE', 55.0),
    'estimated_delivery_days' => (int) env('STORE_ESTIMATED_DELIVERY_DAYS', 7),
    'seller_name' => env('STORE_SELLER_NAME', 'Renuga'),
    'seller_address' => env('STORE_SELLER_ADDRESS', 'V2 BOUTIQUE Studio, Chennai, Tamil Nadu, India'),
    'seller_phone' => env('STORE_SELLER_PHONE', '7306117078'),
];
