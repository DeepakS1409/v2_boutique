<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AdminLoginRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\User;
use App\Support\IdentifierNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AdminAuthController extends Controller
{
    public function login(AdminLoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $rawIdentifier = trim($validated['identifier']);

        if (IdentifierNormalizer::isEmail($rawIdentifier)) {
            $email = IdentifierNormalizer::normalizeEmail($rawIdentifier);
            $user = User::where('email', $email)->where('is_active', '!=', false)->first()
                ?? User::where('email', $email)->first();
        } else {
            $mobile = IdentifierNormalizer::normalizeMobile($rawIdentifier);
            $user = $mobile
                ? (User::where('mobile_number', $mobile)->where('is_active', '!=', false)->first()
                    ?? User::where('mobile_number', $mobile)->first())
                : null;
        }

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials. Please check your details and try again.',
            ], 401);
        }

        if ($user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'This account does not have Super Admin access.',
            ], 403);
        }

        if (! (bool) ($user->is_active ?? true)) {
            return response()->json([
                'success' => false,
                'message' => 'This Super Admin account is inactive.',
            ], 403);
        }

        $token = $user->createToken('super-admin-api')->plainTextToken;

        return response()->json([
            'success' => true,
            'data' => [
                'user' => new UserResource($user),
                'token' => $token,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'success' => true,
            'message' => 'Admin logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin authorization required.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'mobile_number' => ['required', 'string', 'max:20'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $normalizedEmail = IdentifierNormalizer::normalizeEmail((string) $request->input('email'));
        $rawMobile = (string) $request->input('mobile_number');
        $cleanedMobile = preg_replace('/[\s\-()]/', '', trim($rawMobile)) ?? '';

        if (! preg_match('/^(?:\+?91|0)?[6-9]\d{9}$/', $cleanedMobile)) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter a valid 10-digit Indian mobile number.',
            ], 422);
        }

        $normalizedMobile = IdentifierNormalizer::normalizeMobile($cleanedMobile);

        $duplicateEmail = User::query()
            ->where('email', $normalizedEmail)
            ->where('is_active', '!=', false)
            ->where('_id', '!=', $user->id)
            ->exists();

        if ($duplicateEmail) {
            return response()->json([
                'success' => false,
                'message' => 'This email address is already registered to another active account.',
            ], 422);
        }

        $duplicateMobile = User::query()
            ->where('mobile_number', $normalizedMobile)
            ->where('is_active', '!=', false)
            ->where('_id', '!=', $user->id)
            ->exists();

        if ($duplicateMobile) {
            return response()->json([
                'success' => false,
                'message' => 'This mobile number is already registered to another account.',
            ], 422);
        }

        $user->update([
            'name' => trim((string) $request->input('name')),
            'email' => $normalizedEmail,
            'mobile_number' => $normalizedMobile,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Admin profile updated successfully.',
            'data' => new UserResource($user->fresh()),
        ]);
    }
}
