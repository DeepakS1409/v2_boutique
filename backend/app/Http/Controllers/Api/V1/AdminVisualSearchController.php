<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\VisualSearchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AdminVisualSearchController extends Controller
{
    public function search(Request $request, VisualSearchService $visualSearch): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:15360'],
            'imageBase64' => ['nullable', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $binary = null;

        if ($request->hasFile('image')) {
            $file = $request->file('image');
            if ($file && $file->isValid()) {
                $content = @file_get_contents($file->getRealPath());
                $binary = $content !== false ? $content : null;
            }
        } elseif ($request->filled('imageBase64')) {
            $raw = trim((string) $request->input('imageBase64'));
            $commaPos = strpos($raw, ',');
            $base64Part = $commaPos !== false ? substr($raw, $commaPos + 1) : $raw;
            $decoded = base64_decode($base64Part, true);
            $binary = $decoded !== false ? $decoded : null;
        }

        if ($binary === null || $binary === '') {
            return response()->json([
                'success' => false,
                'message' => 'Please upload a valid image file (JPG, PNG, or WebP) to search.',
            ], 422);
        }

        try {
            $result = $visualSearch->searchByBinary($binary);

            return response()->json([
                'success' => true,
                'message' => count($result['matches']) > 0
                    ? 'Visual search completed.'
                    : 'No visually similar products found.',
                'data' => $result,
            ]);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        } catch (\RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 500);
        }
    }
}
