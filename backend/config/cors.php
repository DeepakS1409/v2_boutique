<?php

$configuredOrigins = array_map(
    fn (string $origin) => rtrim(trim($origin), '/'),
    explode(',', (string) env('FRONTEND_URL', 'http://localhost:5173'))
);

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        $configuredOrigins,
        [
            'https://v2-boutique.vercel.app',
            'http://localhost:5173',
            'http://127.0.0.1:5173',
        ]
    )))),

    'allowed_origins_patterns' => [
        '#^https://v2-boutique(?:-[a-z0-9-]+)?\.vercel\.app$#',
    ],

    'allowed_headers' => [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin',
    ],

    'exposed_headers' => [],

    'max_age' => 86400,

    'supports_credentials' => true,
];
