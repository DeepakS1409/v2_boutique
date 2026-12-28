<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class AdminCategoryController extends Controller
{
    private function serializeCategory(Category $category): array
    {
        return [
            'id' => (string) $category->id,
            'name' => (string) $category->name,
            'slug' => (string) $category->slug,
            'description' => (string) ($category->description ?? ''),
            'status' => $category->status === 'archived' ? 'archived' : 'active',
        ];
    }

    private function uniqueSlug(string $name, ?string $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'category';
        $slug = $base;
        $counter = 1;

        while (true) {
            $query = Category::query()->where('slug', $slug);
            if ($ignoreId) {
                $query->where('_id', '!=', $ignoreId);
            }
            if (! $query->exists()) {
                return $slug;
            }
            $counter++;
            $slug = "{$base}-{$counter}";
        }
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'string', 'in:active,archived'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $name = trim((string) $request->input('name'));
        $duplicate = Category::query()
            ->where('slug', Str::slug($name))
            ->orWhere('name', $name)
            ->exists();

        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => "Category \"{$name}\" already exists.",
            ], 422);
        }

        $status = $request->input('status') === 'archived' ? 'archived' : 'active';

        $category = Category::create([
            'name' => $name,
            'slug' => $this->uniqueSlug($name),
            'description' => trim((string) ($request->input('description') ?? '')),
            'status' => $status,
            'is_active' => $status === 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully.',
            'data' => $this->serializeCategory($category),
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if (! $category) {
            return response()->json([
                'success' => false,
                'message' => 'Category not found.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'string', 'in:active,archived'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $name = trim((string) $request->input('name'));
        $status = $request->input('status') === 'archived' ? 'archived' : 'active';

        $category->update([
            'name' => $name,
            'slug' => $this->uniqueSlug($name, (string) $category->id),
            'description' => trim((string) ($request->input('description') ?? '')),
            'status' => $status,
            'is_active' => $status === 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully.',
            'data' => $this->serializeCategory($category->fresh()),
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if (! $category) {
            return response()->json([
                'success' => false,
                'message' => 'Category not found.',
            ], 404);
        }

        $linkedCount = Product::query()
            ->where('category_id', (string) $category->id)
            ->count();

        if ($linkedCount > 0) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete \"{$category->name}\" because {$linkedCount} product(s) are assigned to it. Reassign or delete those products first.",
            ], 422);
        }

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Category deleted successfully.',
        ]);
    }
}
