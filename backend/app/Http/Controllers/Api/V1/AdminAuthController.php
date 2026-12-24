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

class AdminAuthController extends Controller
{
    public function login(AdminLoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $rawIdentifier = trim($validated['identifier']);

        if (IdentifierNormalizer::isEmail($rawIdentifier)) {
            $email = IdentifierNormalizer::normalizeEmail($rawIdentifier);
            $user = User::where('email', $email)->first();
        } else {
            $mobile = IdentifierNormalizer::normalizeMobile($rawIdentifier);
            $user = $mobile
                ? User::where('mobile_number', $mobile)->first()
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
}
