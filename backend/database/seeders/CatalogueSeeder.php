<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogueSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Outerwear', 'description' => 'Coats, trenches, and cold-weather layers.'],
            ['name' => 'Dresses', 'description' => 'Silk and cashmere column dresses.'],
            ['name' => 'Tailoring', 'description' => 'Structured blazers and tailored separates.'],
            ['name' => 'Bottom Wear', 'description' => 'Pleated and wide-leg trousers.'],
            ['name' => 'Tops', 'description' => 'Draped silk blouses and shirting.'],
            ['name' => 'Accessories', 'description' => 'Handwoven cashmere shawls and wraps.'],
            ['name' => 'Ethnic Wear', 'description' => 'Handwoven silk ensembles.'],
        ];

        $categoryMap = [];
        foreach ($categories as $cat) {
            $slug = Str::slug($cat['name']);
            $record = Category::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $cat['name'],
                    'description' => $cat['description'],
                    'status' => 'active',
                    'is_active' => true,
                ]
            );
            $categoryMap[$cat['name']] = $record->id;
        }

        $products = [
            [
                'slug' => 'solstice-double-faced-coat',
                'name' => 'Solstice Double-Faced Coat',
                'category' => 'Outerwear',
                'collection_tag' => 'Capsule 01 · Outerwear',
                'material' => '100% Virgin Cashmere · Sand',
                'selling_price' => 2450,
                'original_price' => null,
                'badge' => 'Best Seller',
                'edition_code' => 'NO. 01',
                'silhouette_note' => 'Unlined hand-finished seams with a relaxed dropped shoulder.',
                'description' => 'A soft, double-faced cashmere coat tailored for effortless warmth. Features deep side pockets and a clean draped collar.',
                'stock_quantity' => 8,
                'is_featured' => true,
                'tags' => ['Best Sellers', 'New Arrivals'],
                'images' => [
                    'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => true, 'L' => true, 'XL' => false],
                'colours' => [
                    ['Sand', '#D8CBB8', true],
                    ['Espresso', '#2B2420', true],
                    ['Ivory', '#F4EFE6', false],
                ],
            ],
            [
                'slug' => 'serene-silk-column-dress',
                'name' => 'Serene Silk Column Dress',
                'category' => 'Dresses',
                'collection_tag' => 'Capsule 01 · Evening',
                'material' => 'Mulberry Silk Satin · Ivory',
                'selling_price' => 1420,
                'original_price' => 1680,
                'badge' => '15% Off',
                'edition_code' => 'NO. 02',
                'silhouette_note' => 'Bias-cut fluid drape with concealed French side-seam closure.',
                'description' => 'Cut from smooth mulberry silk that moves gracefully with every step. Easy to wear for evening dinners or special occasions.',
                'stock_quantity' => 4,
                'is_featured' => true,
                'tags' => ['New Arrivals'],
                'images' => [
                    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => true, 'L' => false, 'XL' => true],
                'colours' => [
                    ['Ivory', '#F4EFE6', true],
                    ['Sand', '#D8CBB8', true],
                    ['Espresso', '#2B2420', true],
                ],
            ],
            [
                'slug' => 'architectural-wool-blazer',
                'name' => 'Architectural Wool Blazer',
                'category' => 'Tailoring',
                'collection_tag' => 'Capsule 01 · Tailoring',
                'material' => 'Italian Barathea Wool · Espresso',
                'selling_price' => 1490,
                'original_price' => null,
                'badge' => null,
                'edition_code' => 'NO. 03',
                'silhouette_note' => 'Sculpted lapel geometry with natural horn buttons.',
                'description' => 'A structured yet comfortable wool blazer with clean lapels and natural horn buttons. Pairs easily with trousers or dresses.',
                'stock_quantity' => 10,
                'is_featured' => true,
                'tags' => ['Best Sellers'],
                'images' => [
                    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => false, 'S' => true, 'M' => true, 'L' => true, 'XL' => true],
                'colours' => [
                    ['Espresso', '#2B2420', true],
                    ['Sand', '#D8CBB8', true],
                ],
            ],
            [
                'slug' => 'palazzo-pleated-trouser',
                'name' => 'Palazzo Pleated Trouser',
                'category' => 'Bottom Wear',
                'collection_tag' => 'Capsule 01 · Bottom Wear',
                'material' => 'Silk-Wool Gabardine · Warm Taupe',
                'selling_price' => 890,
                'original_price' => null,
                'badge' => null,
                'edition_code' => 'NO. 04',
                'silhouette_note' => 'High-waisted double front pleats with elongated wide leg.',
                'description' => 'Relaxed wide-leg trousers crafted from breathable silk-wool gabardine. Designed for all-day comfort and a clean drape.',
                'stock_quantity' => 12,
                'is_featured' => true,
                'tags' => ['Best Sellers'],
                'images' => [
                    'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => true, 'L' => true, 'XL' => true],
                'colours' => [
                    ['Warm Taupe', '#9D8E7E', true],
                    ['Espresso', '#2B2420', true],
                ],
            ],
            [
                'slug' => 'atelier-trench-overcoat',
                'name' => 'Atelier Trench Overcoat',
                'category' => 'Outerwear',
                'collection_tag' => 'Capsule 01 · Outerwear',
                'material' => 'Water-Repellent Cotton Twill · Stone',
                'selling_price' => 1630,
                'original_price' => 1920,
                'badge' => '15% Off',
                'edition_code' => 'NO. 05',
                'silhouette_note' => 'Storm-flap architectural back yoke and belted waist.',
                'description' => 'A weather-resistant cotton twill trench with an adjustable waist belt and clean storm-flap back detail.',
                'stock_quantity' => 5,
                'is_featured' => false,
                'tags' => ['New Arrivals'],
                'images' => [
                    'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => false, 'L' => true, 'XL' => true],
                'colours' => [
                    ['Stone', '#C7BCB0', true],
                    ['Sand', '#D8CBB8', true],
                ],
            ],
            [
                'slug' => 'como-draped-silk-blouse',
                'name' => 'Como Draped Silk Blouse',
                'category' => 'Tops',
                'collection_tag' => 'Capsule 01 · Tops',
                'material' => '100% Crepe de Chine · Alabaster',
                'selling_price' => 760,
                'original_price' => null,
                'badge' => null,
                'edition_code' => 'NO. 06',
                'silhouette_note' => 'Asymmetric collar drape with elongated French cuffs.',
                'description' => 'Soft silk blouse with a gentle draped neckline and buttoned cuffs. Smooth against the skin and easy to layer.',
                'stock_quantity' => 15,
                'is_featured' => false,
                'tags' => ['New Arrivals', 'Best Sellers'],
                'images' => [
                    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => true, 'L' => true, 'XL' => false],
                'colours' => [
                    ['Ivory', '#F4EFE6', true],
                    ['Sand', '#D8CBB8', true],
                ],
            ],
            [
                'slug' => 'biella-cashmere-knit-column',
                'name' => 'Biella Cashmere Knit Column',
                'category' => 'Dresses',
                'collection_tag' => 'Capsule 01 · Knitwear',
                'material' => 'Spun Cashmere Rib · Charcoal',
                'selling_price' => 1340,
                'original_price' => null,
                'badge' => null,
                'edition_code' => 'NO. 07',
                'silhouette_note' => 'Fine-gauge architectural rib that contours without tension.',
                'description' => 'A full-length fine-ribbed cashmere dress that feels light, warm, and soft without clinging.',
                'stock_quantity' => 6,
                'is_featured' => false,
                'tags' => ['New Arrivals'],
                'images' => [
                    'https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['XS' => true, 'S' => true, 'M' => true, 'L' => true, 'XL' => true],
                'colours' => [
                    ['Espresso', '#2B2420', true],
                    ['Stone', '#C7BCB0', true],
                ],
            ],
            [
                'slug' => 'kashmir-handloom-shawl',
                'name' => 'Kashmir Handloom Shawl',
                'category' => 'Accessories',
                'collection_tag' => 'Capsule 01 · Accessories',
                'material' => 'Pure Handspun Cashmere · Antique Gold',
                'selling_price' => 540,
                'original_price' => null,
                'badge' => 'New',
                'edition_code' => 'NO. 08',
                'silhouette_note' => 'Featherlight woven wrap with delicate eyelash fringe.',
                'description' => 'An oversized handwoven cashmere wrap that drapes effortlessly over coats or evening dresses.',
                'stock_quantity' => 14,
                'is_featured' => false,
                'tags' => ['New Arrivals', 'Best Sellers'],
                'images' => [
                    'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['One Size' => true],
                'colours' => [
                    ['Sand', '#D8CBB8', true],
                    ['Espresso', '#2B2420', true],
                ],
            ],
            [
                'slug' => 'zari-silk-kurta-ensemble',
                'name' => 'Zari Silk Tunic Ensemble',
                'category' => 'Ethnic Wear',
                'collection_tag' => 'Capsule 01 · Ethnic Wear',
                'material' => 'Handwoven Chanderi Silk · Espresso',
                'selling_price' => 1180,
                'original_price' => null,
                'badge' => null,
                'edition_code' => 'NO. 09',
                'silhouette_note' => 'Subtle antique gold zari border with fluid straight trousers.',
                'description' => 'A refined two-piece silk tunic and trouser set finished with restrained antique gold hand-weaving.',
                'stock_quantity' => 0,
                'is_featured' => false,
                'tags' => ['Best Sellers'],
                'images' => [
                    'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=720&q=80',
                    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=720&q=80',
                ],
                'sizes' => ['S' => false, 'M' => false, 'L' => false],
                'colours' => [
                    ['Espresso', '#2B2420', false],
                    ['Ivory', '#F4EFE6', false],
                ],
            ],
        ];

        foreach ($products as $item) {
            $product = Product::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'category_id' => $categoryMap[$item['category']],
                    'selling_price' => $item['selling_price'],
                    'original_price' => $item['original_price'],
                    'stock_quantity' => $item['stock_quantity'],
                    'status' => 'active',
                    'is_featured' => $item['is_featured'],
                    'material' => $item['material'],
                    'badge' => $item['badge'],
                    'edition_code' => $item['edition_code'],
                    'collection_tag' => $item['collection_tag'],
                    'silhouette_note' => $item['silhouette_note'],
                    'tags' => $item['tags'],
                ]
            );

            foreach ($item['images'] as $idx => $url) {
                ProductImage::updateOrCreate(
                    [
                        'product_id' => $product->id,
                        'image_position' => $idx + 1,
                    ],
                    [
                        'image_url' => $url,
                    ]
                );
            }

            foreach ($item['sizes'] as $size => $sizeAvailable) {
                foreach ($item['colours'] as [$colourName, $colourHex, $colourAvailable]) {
                    $available = $sizeAvailable && $colourAvailable && $item['stock_quantity'] > 0;
                    ProductVariant::updateOrCreate(
                        [
                            'product_id' => $product->id,
                            'size' => $size,
                            'colour_name' => $colourName,
                        ],
                        [
                            'colour_hex' => $colourHex,
                            'stock_quantity' => $available ? $item['stock_quantity'] : 0,
                            'is_available' => $available,
                        ]
                    );
                }
            }
        }
    }
}
