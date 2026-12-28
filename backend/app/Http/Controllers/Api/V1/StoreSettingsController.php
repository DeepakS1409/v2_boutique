<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class StoreSettingsController extends Controller
{
    private function serializeSettings(?StoreSetting $record): array
    {
        return [
            'boutiqueName' => $record?->store_name ?: 'V2 BOUTIQUE',
            'storeDescription' => $record?->store_description
                ?: 'Timeless luxury clothing made with soft natural fabrics and careful tailoring.',
            'contactEmail' => $record?->contact_email ?: '',
            'contactPhone' => $record?->contact_phone ?: '',
            'showFeaturedCollections' => $record !== null
                ? (bool) $record->show_featured_collections
                : true,
            'showDiscounts' => $record !== null
                ? (bool) $record->show_discounts
                : true,
            'lowStockThreshold' => $record !== null
                ? max(1, (int) $record->low_stock_threshold)
                : 3,
            'deliveryCharge' => (float) config('store.delivery_charge', 55.0),
            'estimatedDeliveryDays' => (int) config('store.estimated_delivery_days', 7),
        ];
    }

    public function show(): JsonResponse
    {
        $record = StoreSetting::query()->where('key', 'default')->first();

        return response()->json([
            'success' => true,
            'data' => $this->serializeSettings($record),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'boutiqueName' => ['required', 'string', 'min:2', 'max:120'],
            'storeDescription' => ['nullable', 'string', 'max:500'],
            'contactEmail' => ['nullable', 'email', 'max:255'],
            'contactPhone' => ['nullable', 'string', 'max:30'],
            'showFeaturedCollections' => ['nullable', 'boolean'],
            'showDiscounts' => ['nullable', 'boolean'],
            'lowStockThreshold' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $record = StoreSetting::updateOrCreate(
            ['key' => 'default'],
            [
                'store_name' => trim((string) $request->input('boutiqueName')),
                'store_description' => trim((string) ($request->input('storeDescription') ?? '')),
                'contact_email' => strtolower(trim((string) ($request->input('contactEmail') ?? ''))),
                'contact_phone' => trim((string) ($request->input('contactPhone') ?? '')),
                'show_featured_collections' => $request->has('showFeaturedCollections')
                    ? $request->boolean('showFeaturedCollections')
                    : true,
                'show_discounts' => $request->has('showDiscounts')
                    ? $request->boolean('showDiscounts')
                    : true,
                'low_stock_threshold' => max(1, (int) ($request->input('lowStockThreshold') ?? 3)),
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Store settings saved successfully.',
            'data' => $this->serializeSettings($record->fresh()),
        ]);
    }
}
