<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSuperAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication required.',
            ], 401);
        }

        if ($user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin access required.',
            ], 403);
        }

        if (! (bool) ($user->is_active ?? true)) {
            return response()->json([
                'success' => false,
                'message' => 'This admin account is inactive.',
            ], 403);
        }

        return $next($request);
    }
}
