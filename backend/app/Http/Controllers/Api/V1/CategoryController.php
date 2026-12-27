<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\CategoryResource;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = Category::query()
            ->where('status', 'active')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $counts = Product::query()
            ->where('status', 'active')
            ->where('stock_quantity', '>', 0)
            ->get(['category_id'])
            ->groupBy('category_id')
            ->map->count();

        $categories->each(function (Category $category) use ($counts) {
            $category->setAttribute('products_count', (int) ($counts[$category->id] ?? 0));
        });

        return response()->json([
            'success' => true,
            'data' => CategoryResource::collection($categories),
        ]);
    }
}
