<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AddressRequest;
use App\Http\Resources\Api\V1\AddressResource;
use App\Models\CustomerAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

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

        $address = DB::transaction(function () use ($user, $validated) {
            $hasAny = $user->addresses()->exists();
            $makeDefault = (bool) ($validated['is_default'] ?? ! $hasAny);

            if ($makeDefault) {
                $user->addresses()->update(['is_default' => false]);
            }

            return $user->addresses()->create([
                'full_name' => trim($validated['full_name']),
                'mobile_number' => trim($validated['mobile_number']),
                'house_flat' => trim($validated['house_flat']),
                'street' => trim($validated['street']),
                'area' => trim($validated['area']),
                'city' => trim($validated['city']),
                'state' => trim($validated['state']),
                'pin_code' => trim($validated['pin_code']),
                'country' => trim($validated['country'] ?? 'India'),
                'landmark' => isset($validated['landmark']) ? trim($validated['landmark']) : null,
                'is_default' => $makeDefault,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Address saved successfully.',
            'data' => new AddressResource($address),
        ], 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if (! $address) {
            return response()->json([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => new AddressResource($address),
        ]);
    }

    public function update(AddressRequest $request, string $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if (! $address) {
            return response()->json([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        $validated = $request->validated();
        $user = $request->user();

        $updated = DB::transaction(function () use ($user, $address, $validated) {
            $makeDefault = array_key_exists('is_default', $validated)
                ? (bool) $validated['is_default']
                : $address->is_default;

            if ($makeDefault) {
                $user->addresses()
                    ->where('id', '!=', $address->id)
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

            return $address->fresh();
        });

        return response()->json([
            'success' => true,
            'message' => 'Address updated successfully.',
            'data' => new AddressResource($updated),
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if (! $address) {
            return response()->json([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        $user = $request->user();

        DB::transaction(function () use ($user, $address) {
            $wasDefault = (bool) $address->is_default;
            $address->delete();

            if ($wasDefault) {
                $replacement = $user->addresses()->latest()->first();
                if ($replacement) {
                    $replacement->update(['is_default' => true]);
                }
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Address deleted successfully.',
        ]);
    }

    public function setDefault(Request $request, string $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if (! $address) {
            return response()->json([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        $user = $request->user();

        DB::transaction(function () use ($user, $address) {
            $user->addresses()
                ->where('id', '!=', $address->id)
                ->update(['is_default' => false]);
            $address->update(['is_default' => true]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Default address updated.',
            'data' => new AddressResource($address->fresh()),
        ]);
    }

    private function findOwnedAddress(Request $request, string $id): ?CustomerAddress
    {
        return CustomerAddress::query()
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();
    }
}
