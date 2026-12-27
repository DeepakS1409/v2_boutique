<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCustomerController extends Controller
{
    private function serializeCustomer(User $customer, int $orderCount = 0, float $totalSpent = 0.0): array
    {
        $isActive = (bool) ($customer->is_active ?? true);

        return [
            'id' => $customer->id,
            'name' => $customer->name,
            'mobileNumber' => $customer->mobile_number ?? '—',
            'email' => $customer->email ?? '—',
            'registeredAt' => $customer->created_at?->toIso8601String(),
            'isActive' => $isActive,
            'status' => $isActive ? 'active' : 'deactivated',
            'orderCount' => $orderCount,
            'totalSpent' => $totalSpent,
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $status = (string) $request->query('status', 'active');
        $search = trim((string) $request->query('q', ''));
        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));

        $baseQuery = User::query()->where('role', 'customer');

        $totalRegistered = (clone $baseQuery)->count();
        $deactivatedCount = (clone $baseQuery)->where('is_active', false)->count();
        $activeCount = max(0, $totalRegistered - $deactivatedCount);

        $query = clone $baseQuery;

        if ($status === 'active') {
            $query->where('is_active', '!=', false);
        } elseif ($status === 'deactivated') {
            $query->where('is_active', false);
        }

        if ($search !== '') {
            $query->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('mobile_number', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        $customerIds = collect($paginator->items())->pluck('id')->map(fn ($id) => (string) $id)->all();
        $ordersByUser = Order::query()
            ->whereIn('user_id', $customerIds)
            ->get()
            ->groupBy(fn (Order $o) => (string) $o->user_id);

        $serialized = collect($paginator->items())->map(function (User $customer) use ($ordersByUser) {
            $userOrders = $ordersByUser->get((string) $customer->id, collect());
            $orderCount = $userOrders->count();
            $totalSpent = (float) $userOrders
                ->where('order_status', '!=', 'cancelled')
                ->sum('total_amount');

            return $this->serializeCustomer($customer, $orderCount, $totalSpent);
        })->values();

        return response()->json([
            'success' => true,
            'data' => [
                'customers' => $serialized,
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'last_page' => $paginator->lastPage(),
                    'total_registered' => $totalRegistered,
                    'active_count' => $activeCount,
                    'deactivated_count' => $deactivatedCount,
                ],
            ],
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $customer = User::query()
            ->where('role', 'customer')
            ->find($id);

        if (! $customer) {
            return response()->json([
                'success' => false,
                'message' => 'Customer not found.',
            ], 404);
        }

        $orders = Order::query()
            ->where('user_id', $customer->id)
            ->orderByDesc('created_at')
            ->get();

        $totalSpent = (float) $orders
            ->where('order_status', '!=', 'cancelled')
            ->sum('total_amount');

        return response()->json([
            'success' => true,
            'data' => [
                'customer' => $this->serializeCustomer($customer, $orders->count(), $totalSpent),
                'orders' => $orders->map(fn (Order $order) => [
                    'id' => $order->id,
                    'orderNumber' => $order->order_number,
                    'createdAt' => $order->created_at?->toIso8601String(),
                    'totalAmount' => (float) $order->total_amount,
                    'orderStatus' => strtolower((string) $order->order_status),
                    'paymentStatus' => (string) $order->payment_status,
                ])->values(),
            ],
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Customer not found.',
            ], 404);
        }

        if ($user->role !== 'customer') {
            return response()->json([
                'success' => false,
                'message' => 'Admin accounts cannot be removed from customer management.',
            ], 403);
        }

        $user->update([
            'is_active' => false,
            'deactivated_at' => now(),
        ]);
        $user->tokens()->delete();

        return response()->json([
            'success' => true,
            'message' => "Customer \"{$user->name}\" has been deactivated.",
            'data' => $this->serializeCustomer($user->fresh()),
        ]);
    }
}
