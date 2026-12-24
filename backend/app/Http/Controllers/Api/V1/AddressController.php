<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AddressRequest;
use App\Http\Resources\Api\V1\AddressResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()
            ->addresses()
            ->orderByDesc('is_default')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'success' => true,
            'data' => AddressResource::collection($addresses),
        ]);
    }

    public function store(AddressRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $fullName = trim($validated['full_name']);
        $mobileNumber = trim($validated['mobile_number']);
        $houseFlat = trim($validated['house_flat']);
        $street = trim($validated['street']);
        $area = trim($validated['area']);
        $city = trim($validated['city']);
        $state = trim($validated['state']);
        $pinCode = trim($validated['pin_code']);

        // Prevent accidental duplicate address creation on repeat submissions
        $existing = $user->addresses()
            ->where('full_name', $fullName)
            ->where('mobile_number', $mobileNumber)
            ->where('house_flat', $houseFlat)
            ->where('street', $street)
            ->where('area', $area)
            ->where('city', $city)
            ->where('state', $state)
            ->where('pin_code', $pinCode)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'message' => 'Address already saved.',
                'data' => new AddressResource($existing),
            ], 200);
        }

        $hasAny = $user->addresses()->exists();
        $makeDefault = (bool) ($validated['is_default'] ?? ! $hasAny);

        if ($makeDefault) {
            $user->addresses()->update(['is_default' => false]);
        }

        $address = $user->addresses()->create([
            'full_name' => $fullName,
            'mobile_number' => $mobileNumber,
            'house_flat' => $houseFlat,
            'street' => $street,
            'area' => $area,
            'city' => $city,
            'state' => $state,
            'pin_code' => $pinCode,
            'country' => trim($validated['country'] ?? 'India'),
            'landmark' => isset($validated['landmark']) ? trim($validated['landmark']) : null,
            'is_default' => $makeDefault,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Address saved successfully.',
            'data' => new AddressResource($address),
        ], 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $address = $request->user()->addresses()->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => new AddressResource($address),
        ]);
    }

    public function update(AddressRequest $request, string $id): JsonResponse
    {
        $user = $request->user();
        $address = $user->addresses()->findOrFail($id);
        $validated = $request->validated();

        $makeDefault = array_key_exists('is_default', $validated)
            ? (bool) $validated['is_default']
            : (bool) $address->is_default;

        if ($makeDefault) {
            $user->addresses()
                ->where('_id', '!=', $address->id)
                ->update(['is_default' => false]);
        }

        $address->update([
            'full_name' => trim($validated['full_name']),
            'mobile_number' => trim($validated['mobile_number']),
            'house_flat' => trim($validated['house_flat']),
            'street' => trim($validated['street']),
            'area' => trim($validated['area']),
            'city' => trim($validated['city']),
            'state' => trim($validated['state']),
            'pin_code' => trim($validated['pin_code']),
            'country' => trim($validated['country'] ?? $address->country ?? 'India'),
            'landmark' => isset($validated['landmark']) ? trim($validated['landmark']) : null,
            'is_default' => $makeDefault,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Address updated successfully.',
            'data' => new AddressResource($address->fresh()),
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $address = $user->addresses()->findOrFail($id);

        $wasDefault = (bool) $address->is_default;
        $address->delete();

        if ($wasDefault) {
            $replacement = $user->addresses()->orderByDesc('created_at')->first();
            if ($replacement) {
                $replacement->update(['is_default' => true]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Address deleted successfully.',
        ]);
    }

    public function setDefault(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $address = $user->addresses()->findOrFail($id);

        $user->addresses()
            ->where('_id', '!=', $address->id)
            ->update(['is_default' => false]);
        $address->update(['is_default' => true]);

        return response()->json([
            'success' => true,
            'message' => 'Default address updated.',
            'data' => new AddressResource($address->fresh()),
        ]);
    }
}
