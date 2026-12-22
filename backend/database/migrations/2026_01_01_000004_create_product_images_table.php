<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_images', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('image_url');
            $table->string('cloudinary_public_id')->nullable();
            $table->unsignedTinyInteger('image_position'); // 1 or 2
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['product_id', 'image_position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_images');
    }
};
