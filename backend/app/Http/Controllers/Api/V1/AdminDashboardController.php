<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class AdminDashboardController extends Controller
{
    public function summary(): JsonResponse
    {
        $orders = Order::query()->with(['items.product.images'])->orderByDesc('created_at')->get();
        $products = Product::query()->with(['category', 'images'])->get();
        $totalCustomers = User::query()->where('role', 'customer')->count();
        $payments = Payment::query()->orderByDesc('created_at')->limit(25)->get();

        $nonCancelledOrders = $orders->where('order_status', '!=', 'cancelled');
        $totalSales = (float) $nonCancelledOrders->sum('total_amount');

        $statusKeys = [
            'new',
            'pending',
            'confirmed',
            'accepted',
            'packed',
            'dispatched',
            'delivered',
            'cancelled',
        ];
        $orderStatusSummary = [];
        foreach ($statusKeys as $status) {
            $orderStatusSummary[$status] = $orders->where('order_status', $status)->count();
        }

        // Last 7 days sales overview
        $salesOverview = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $dayKey = $date->format('Y-m-d');
            $dayOrders = $nonCancelledOrders->filter(function ($order) use ($dayKey) {
                return $order->created_at && $order->created_at->format('Y-m-d') === $dayKey;
            });

            $salesOverview[] = [
                'date' => $dayKey,
                'label' => $date->format('D'),
                'sales' => (float) $dayOrders->sum('total_amount'),
                'orders' => $dayOrders->count(),
            ];
        }

        $recentOrders = $orders->take(6)->map(function (Order $order) {
            $firstItem = $order->items->first();
            $image = $firstItem?->product_image_snapshot;
            if (! $image && $firstItem?->product) {
                $image = $firstItem->product->images->sortBy('image_position')->first()?->image_url ?? '';
            }

            return [
                'id' => $order->id,
                'orderNumber' => $order->order_number,
                'customerName' => $order->delivery_address_snapshot['fullName']
                    ?? $order->delivery_address_snapshot['full_name']
                    ?? 'Customer',
                'image' => $image ?? '',
                'itemsCount' => $order->items->count(),
                'totalAmount' => (float) $order->total_amount,
                'paymentMethod' => $order->payment_method,
                'paymentStatus' => $order->payment_status,
                'orderStatus' => $order->order_status,
                'createdAt' => $order->created_at?->toIso8601String(),
            ];
        })->values();

        // Best-selling products from real order_items if available
        $orderItems = OrderItem::query()->get();
        $bestSellingProducts = $orderItems
            ->groupBy('product_id')
            ->map(function ($group, $productId) {
                $first = $group->first();
                return [
                    'productId' => (string) $productId,
                    'name' => $first->product_name_snapshot ?? 'Product',
                    'image' => $first->product_image_snapshot ?? '',
                    'unitsSold' => (int) $group->sum('quantity'),
                    'revenue' => (float) $group->sum('line_total'),
                ];
            })
            ->sortByDesc('unitsSold')
            ->take(5)
            ->values();

        $lowStockAlerts = $products
            ->filter(fn (Product $p) => (int) $p->stock_quantity <= 5)
            ->sortBy('stock_quantity')
            ->take(8)
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'category' => $p->category?->name ?? 'Catalogue',
                'image' => $p->images->sortBy('image_position')->first()?->image_url ?? '',
                'stockQuantity' => (int) $p->stock_quantity,
                'status' => $p->status,
            ])
            ->values();

        $paymentRecords = $payments->map(fn (Payment $p) => [
            'id' => $p->id,
            'orderId' => (string) $p->order_id,
            'provider' => $p->payment_provider,
            'providerPaymentId' => $p->provider_payment_id,
            'amount' => (float) $p->amount,
            'status' => $p->status,
            'createdAt' => $p->created_at?->toIso8601String(),
        ])->values();

        return response()->json([
            'success' => true,
            'data' => [
                'metrics' => [
                    'totalSales' => $totalSales,
                    'totalOrders' => $orders->count(),
                    'totalProducts' => $products->count(),
                    'totalCustomers' => $totalCustomers,
                ],
                'orderStatusSummary' => $orderStatusSummary,
                'salesOverview' => $salesOverview,
                'recentOrders' => $recentOrders,
                'bestSellingProducts' => $bestSellingProducts,
                'lowStockAlerts' => $lowStockAlerts,
                'payments' => $paymentRecords,
            ],
        ]);
    }
}
