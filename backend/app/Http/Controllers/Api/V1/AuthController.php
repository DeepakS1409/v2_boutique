<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\User;
use App\Support\IdentifierNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => IdentifierNormalizer::normalizeEmail($validated['email']),
            'mobile_number' => ! empty($validated['mobile_number'])
                ? IdentifierNormalizer::normalizeMobile($validated['mobile_number'])
                : null,
            // Public registration can never create admin or super_admin users
            'role' => 'customer',
            'is_active' => true,
            'password' => $validated['password'],
        ]);

        $token = $user->createToken('customer-api')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Account created successfully.',
            'data' => [
                'user' => new UserResource($user),
                'token' => $token,
            ],
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $email = strtolower(trim($validated['email']));

        $user = User::where('email', $email)
            ->where('is_active', '!=', false)
            ->first()
            ?? User::where('email', $email)->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email or password is incorrect.',
            ], 401);
        }

        if ($user->role !== 'customer') {
            return response()->json([
                'success' => false,
                'message' => 'Please use the Admin Portal to sign in with an admin account.',
            ], 403);
        }

        if (! (bool) ($user->is_active ?? true)) {
            return response()->json([
                'success' => false,
                'message' => 'This account is currently inactive.',
            ], 403);
        }

        $token = $user->createToken('customer-api')->plainTextToken;

        return response()->json([
            'success' => true,
            'data' => [
                'user' => new UserResource($user),
                'token' => $token,
            ],
        ]);
    }

    public function loginMobile(Request $request): JsonResponse
    {
        $rawMobile = $request->input('mobile_number')
            ?? $request->input('mobileNumber')
            ?? $request->input('mobile')
            ?? $request->input('phone');

        $validator = Validator::make([
            'mobile_number' => is_string($rawMobile) ? trim($rawMobile) : $rawMobile,
            'password' => $request->input('password'),
        ], [
            'mobile_number' => ['required', 'string', 'max:20'],
            'password' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter your mobile number and password.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $mobile = IdentifierNormalizer::normalizeMobile((string) $rawMobile);
        if (! $mobile || ! preg_match('/^\+91[6-9]\d{9}$/', $mobile)) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter a valid 10-digit Indian mobile number.',
            ], 422);
        }

        $user = User::where('mobile_number', $mobile)
            ->where('is_active', '!=', false)
            ->first()
            ?? User::where('mobile_number', $mobile)->first();

        if (! $user || ! Hash::check((string) $request->input('password'), $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Mobile number or password is incorrect.',
            ], 401);
        }

        if ($user->role !== 'customer') {
            return response()->json([
                'success' => false,
                'message' => 'Please use the Admin Portal to sign in with an admin account.',
            ], 403);
        }

        if (! (bool) ($user->is_active ?? true)) {
            return response()->json([
                'success' => false,
                'message' => 'This account is currently inactive.',
            ], 403);
        }

        $token = $user->createToken('customer-api')->plainTextToken;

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
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()),
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'string', 'email'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter a valid email address.',
                'errors' => $validator->errors(),
            ], 422);
        }

        Password::sendResetLink([
            'email' => strtolower(trim($request->input('email'))),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'If an account exists for that email, a password reset link has been sent.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please check your password reset details.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $status = Password::reset(
            [
                'email' => strtolower(trim($request->input('email'))),
                'password' => $request->input('password'),
                'password_confirmation' => $request->input('password_confirmation'),
                'token' => $request->input('token'),
            ],
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                // Revoke existing tokens on password reset
                $user->tokens()->delete();
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'success' => false,
                'message' => __($status),
            ], 422);
        }

        return response()->json([
            'success' => true,
            'message' => 'Your password has been reset successfully.',
        ]);
    }
}
