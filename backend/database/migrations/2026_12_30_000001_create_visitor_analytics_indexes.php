<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        Schema::connection('mongodb')->table('visitor_daily', function (Blueprint $collection) {
            $collection->unique(['date_ist', 'visitor_id'], 'uniq_visitor_daily_date_visitor');
            $collection->index('last_seen_at', 'idx_visitor_daily_last_seen');
            $collection->index('month_ist', 'idx_visitor_daily_month');
            $collection->index('source_category', 'idx_visitor_daily_source');
            $collection->index('device_category', 'idx_visitor_daily_device');
        });

        Schema::connection('mongodb')->table('visitor_page_views', function (Blueprint $collection) {
            $collection->index('date_ist', 'idx_vpv_date');
            $collection->index('month_ist', 'idx_vpv_month');
            $collection->index('viewed_at', 'idx_vpv_viewed_at');
            $collection->index(['visitor_id', 'date_ist', 'path'], 'idx_vpv_dedupe');
            $collection->index(['is_product_page', 'product_slug'], 'idx_vpv_product');
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('visitor_daily', function (Blueprint $collection) {
            $collection->dropIndex('uniq_visitor_daily_date_visitor');
            $collection->dropIndex('idx_visitor_daily_last_seen');
            $collection->dropIndex('idx_visitor_daily_month');
            $collection->dropIndex('idx_visitor_daily_source');
            $collection->dropIndex('idx_visitor_daily_device');
        });

        Schema::connection('mongodb')->table('visitor_page_views', function (Blueprint $collection) {
            $collection->dropIndex('idx_vpv_date');
            $collection->dropIndex('idx_vpv_month');
            $collection->dropIndex('idx_vpv_viewed_at');
            $collection->dropIndex('idx_vpv_dedupe');
            $collection->dropIndex('idx_vpv_product');
        });
    }
};
