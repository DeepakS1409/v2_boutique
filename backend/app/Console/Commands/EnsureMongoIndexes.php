<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class EnsureMongoIndexes extends Command
{
    protected $signature = 'mongodb:ensure-indexes';

    protected $description = 'Create idempotent MongoDB indexes for V2 BOUTIQUE collections.';

    public function handle(): int
    {
        $db = DB::connection('mongodb')->getMongoDB();

        $db->selectCollection('users')->createIndex(['email' => 1], ['unique' => true, 'name' => 'idx_users_email_unique']);
        $db->selectCollection('users')->createIndex(
            ['mobile_number' => 1],
            [
                'unique' => true,
                'partialFilterExpression' => ['mobile_number' => ['$type' => 'string']],
                'name' => 'idx_users_mobile_unique',
            ]
        );
        $db->selectCollection('users')->createIndex(['role' => 1, 'is_active' => 1], ['name' => 'idx_users_role_active']);

        $db->selectCollection('personal_access_tokens')->createIndex(['token' => 1], ['unique' => true, 'name' => 'idx_pat_token_unique']);
        $db->selectCollection('personal_access_tokens')->createIndex(['tokenable_type' => 1, 'tokenable_id' => 1], ['name' => 'idx_pat_tokenable']);

        $db->selectCollection('categories')->createIndex(['slug' => 1], ['unique' => true, 'name' => 'idx_categories_slug_unique']);
        $db->selectCollection('categories')->createIndex(['status' => 1, 'is_active' => 1], ['name' => 'idx_categories_status']);

        $db->selectCollection('products')->createIndex(['slug' => 1], ['unique' => true, 'name' => 'idx_products_slug_unique']);
        $db->selectCollection('products')->createIndex(['status' => 1, 'is_featured' => -1, 'created_at' => -1], ['name' => 'idx_products_listing']);
        $db->selectCollection('products')->createIndex(['category_id' => 1], ['name' => 'idx_products_category']);

        $db->selectCollection('product_images')->createIndex(['product_id' => 1, 'image_position' => 1], ['unique' => true, 'name' => 'idx_product_images_pos']);
        $db->selectCollection('product_variants')->createIndex(['product_id' => 1, 'size' => 1, 'colour_name' => 1], ['unique' => true, 'name' => 'idx_product_variants_unique']);

        $db->selectCollection('customer_addresses')->createIndex(['user_id' => 1, 'is_default' => -1, 'created_at' => -1], ['name' => 'idx_addresses_user']);
        $db->selectCollection('cart_items')->createIndex(['user_id' => 1, 'product_id' => 1, 'size' => 1, 'colour' => 1], ['unique' => true, 'name' => 'idx_cart_items_unique']);

        $db->selectCollection('orders')->createIndex(['order_number' => 1], ['unique' => true, 'name' => 'idx_orders_number_unique']);
        $db->selectCollection('orders')->createIndex(['user_id' => 1, 'created_at' => -1], ['name' => 'idx_orders_user']);
        $db->selectCollection('order_items')->createIndex(['order_id' => 1], ['name' => 'idx_order_items_order']);

        $this->info('MongoDB indexes verified and created successfully.');

        return self::SUCCESS;
    }
}
