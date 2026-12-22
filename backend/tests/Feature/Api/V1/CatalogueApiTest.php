<?php

namespace Tests\Feature\Api\V1;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogueApiTest extends TestCase
{
    use RefreshDatabase;

    private function seedCatalogueFixtures(): void
    {
        $outerwear = Category::create([
            'name' => 'Outerwear',
            'slug' => 'outerwear',
            'description' => 'Coats and trenches',
            'status' => 'active',
            'is_active' => true,
        ]);

        $dresses = Category::create([
            'name' => 'Dresses',
            'slug' => 'dresses',
            'description' => 'Silk dresses',
            'status' => 'active',
            'is_active' => true,
        ]);

        Category::create([
            'name' => 'Archived Category',
            'slug' => 'archived-category',
            'status' => 'archived',
            'is_active' => false,
        ]);

        $coat = Product::create([
            'name' => 'Solstice Double-Faced Coat',
            'slug' => 'solstice-double-faced-coat',
            'description' => 'Soft virgin cashmere coat.',
            'category_id' => $outerwear->id,
            'selling_price' => 2450,
            'original_price' => null,
            'stock_quantity' => 8,
            'status' => 'active',
            'is_featured' => true,
            'tags' => ['Best Sellers'],
        ]);
        ProductImage::create([
            'product_id' => $coat->id,
            'image_url' => 'https://example.com/coat-2.jpg',
            'image_position' => 2,
        ]);
        ProductImage::create([
            'product_id' => $coat->id,
            'image_url' => 'https://example.com/coat-1.jpg',
            'image_position' => 1,
        ]);
        ProductVariant::create([
            'product_id' => $coat->id,
            'size' => 'M',
            'colour_name' => 'Sand',
            'colour_hex' => '#D8CBB8',
            'stock_quantity' => 8,
            'is_available' => true,
        ]);

        $dress = Product::create([
            'name' => 'Serene Silk Column Dress',
            'slug' => 'serene-silk-column-dress',
            'description' => 'Mulberry silk satin dress.',
            'category_id' => $dresses->id,
            'selling_price' => 1420,
            'original_price' => 1680,
            'stock_quantity' => 4,
            'status' => 'active',
            'is_featured' => false,
            'tags' => ['New Arrivals'],
        ]);
        ProductImage::create([
            'product_id' => $dress->id,
            'image_url' => 'https://example.com/dress-1.jpg',
            'image_position' => 1,
        ]);
        ProductImage::create([
            'product_id' => $dress->id,
            'image_url' => 'https://example.com/dress-2.jpg',
            'image_position' => 2,
        ]);

        // Draft product should never appear in public endpoints
        $draft = Product::create([
            'name' => 'Draft Velvet Jacket',
            'slug' => 'draft-velvet-jacket',
            'description' => 'Not published yet.',
            'category_id' => $outerwear->id,
            'selling_price' => 1800,
            'stock_quantity' => 5,
            'status' => 'draft',
            'is_featured' => true,
        ]);
        ProductImage::create([
            'product_id' => $draft->id,
            'image_url' => 'https://example.com/draft-1.jpg',
            'image_position' => 1,
        ]);
        ProductImage::create([
            'product_id' => $draft->id,
            'image_url' => 'https://example.com/draft-2.jpg',
            'image_position' => 2,
        ]);
    }

    public function test_categories_endpoint_returns_only_active_categories(): void
    {
        $this->seedCatalogueFixtures();

        $response = $this->getJson('/api/v1/categories');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['slug' => 'archived-category']);
    }

    public function test_products_endpoint_returns_active_products_with_pagination_and_filters(): void
    {
        $this->seedCatalogueFixtures();

        $response = $this->getJson('/api/v1/products?per_page=1&page=1&sort=price_asc');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'serene-silk-column-dress')
            ->assertJsonPath('data.0.discount_percent', 15)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.last_page', 2);

        $filtered = $this->getJson('/api/v1/products?category=outerwear&min_price=2000');
        $filtered->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'solstice-double-faced-coat');
    }

    public function test_featured_products_endpoint_excludes_drafts_and_non_featured(): void
    {
        $this->seedCatalogueFixtures();

        $response = $this->getJson('/api/v1/products/featured');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'solstice-double-faced-coat');
    }

    public function test_product_search_returns_matches_and_empty_state(): void
    {
        $this->seedCatalogueFixtures();

        $match = $this->getJson('/api/v1/products/search?q=mulberry');
        $match->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'serene-silk-column-dress');

        $empty = $this->getJson('/api/v1/products/search?q=nonexistentitem');
        $empty->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(0, 'data');
    }

    public function test_product_detail_orders_images_and_returns_404_for_invalid_or_draft_slug(): void
    {
        $this->seedCatalogueFixtures();

        $ok = $this->getJson('/api/v1/products/solstice-double-faced-coat');
        $ok->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.images.0.position', 1)
            ->assertJsonPath('data.images.1.position', 2)
            ->assertJsonPath('data.primary_image', 'https://example.com/coat-1.jpg')
            ->assertJsonPath('data.secondary_image', 'https://example.com/coat-2.jpg');

        $this->getJson('/api/v1/products/draft-velvet-jacket')->assertNotFound();
        $this->getJson('/api/v1/products/does-not-exist')->assertNotFound();
    }

    public function test_invalid_filter_parameters_return_422(): void
    {
        $response = $this->getJson('/api/v1/products?sort=invalid_sort&per_page=500');

        $response->assertStatus(422)
            ->assertJsonPath('success', false);
    }
}
