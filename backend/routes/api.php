<?php

use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\AdminAuthController;
use App\Http\Controllers\Api\V1\AdminCategoryController;
use App\Http\Controllers\Api\V1\AdminCustomerController;
use App\Http\Controllers\Api\V1\AdminDashboardController;
use App\Http\Controllers\Api\V1\AdminOrderController;
use App\Http\Controllers\Api\V1\AdminProductController;
use App\Http\Controllers\Api\V1\AdminShippingLabelController;
use App\Http\Controllers\Api\V1\AdminVisualSearchController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\StoreSettingsController;
use App\Http\Controllers\Api\V1\TrackOrderController;
use App\Http\Controllers\Api\V1\VisitorAnalyticsController;
use App\Http\Controllers\Api\V1\WishlistController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        return response()->json([
            'status' => 'ok',
            'service' => 'V2 BOUTIQUE API',
            'version' => 'v1',
        ]);
    });

    // Public Website Visitor Analytics (Anonymous, Rate-Limited)
    Route::prefix('analytics')->middleware('throttle:analytics-track')->group(function () {
        Route::post('/track', [VisitorAnalyticsController::class, 'track']);
        Route::post('/heartbeat', [VisitorAnalyticsController::class, 'heartbeat']);
    });

    // Public Catalogue & Order Tracking Endpoints
    Route::get('/store-settings', [StoreSettingsController::class, 'show']);
    Route::get('/track/{code}', [TrackOrderController::class, 'show']);
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/products/featured', [ProductController::class, 'featured']);
    Route::get('/products/search', [ProductController::class, 'search']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{slug}', [ProductController::class, 'show']);

    // Customer Authentication (Phase M3 + Mobile Auth)
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth-register');
        Route::post('/register-mobile', [AuthController::class, 'register'])->middleware('throttle:auth-register');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
        Route::post('/login-mobile', [AuthController::class, 'loginMobile'])->middleware('throttle:auth-login');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])
            ->middleware('throttle:auth-password-reset');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])
            ->middleware('throttle:auth-password-reset');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });

    // Super Admin Authentication
    Route::prefix('admin')->group(function () {
        Route::post('/login', [AdminAuthController::class, 'login'])
            ->middleware('throttle:auth-login');

        Route::middleware(['auth:sanctum', 'super_admin'])->group(function () {
            Route::post('/logout', [AdminAuthController::class, 'logout']);
            Route::get('/me', [AdminAuthController::class, 'me']);
            Route::put('/profile', [AdminAuthController::class, 'updateProfile']);
            Route::put('/store-settings', [StoreSettingsController::class, 'update']);
            Route::get('/dashboard', [AdminDashboardController::class, 'summary']);
            Route::get('/products', [AdminProductController::class, 'index']);
            Route::post('/inventory/visual-search', [AdminVisualSearchController::class, 'search']);
            Route::post('/products', [AdminProductController::class, 'store']);
            Route::put('/products/{id}', [AdminProductController::class, 'update']);
            Route::patch('/products/{id}/stock', [AdminProductController::class, 'updateStock']);
            Route::delete('/products/{id}', [AdminProductController::class, 'destroy']);
            Route::get('/categories', [AdminProductController::class, 'categories']);
            Route::post('/categories', [AdminCategoryController::class, 'store']);
            Route::put('/categories/{id}', [AdminCategoryController::class, 'update']);
            Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy']);
            Route::get('/customers', [AdminCustomerController::class, 'index']);
            Route::get('/customers/{id}', [AdminCustomerController::class, 'show']);
            Route::delete('/customers/{id}', [AdminCustomerController::class, 'destroy']);
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/direct-options', [AdminOrderController::class, 'directOptions']);
            Route::post('/orders', [AdminOrderController::class, 'storeDirect']);
            Route::patch('/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);
            Route::patch('/orders/{id}/payment-status', [AdminOrderController::class, 'markPaid']);
            Route::get('/shipping-labels', [AdminShippingLabelController::class, 'index']);
            Route::get('/shipping-labels/scan/{code}', [AdminShippingLabelController::class, 'scan']);
            Route::get('/shipping-labels/{orderId}', [AdminShippingLabelController::class, 'show']);
            Route::post('/shipping-labels/{orderId}/generate', [AdminShippingLabelController::class, 'generate']);
            Route::get('/shipping-labels/{orderId}/pdf', [AdminShippingLabelController::class, 'pdf']);
            Route::get('/visitor-analytics', [VisitorAnalyticsController::class, 'dashboard']);
        });
    });

    // Customer Profile & Addresses (Phase M3)
    Route::prefix('account')->middleware('auth:sanctum')->group(function () {
        Route::get('/profile', [AccountController::class, 'profile']);
        Route::put('/profile', [AccountController::class, 'updateProfile']);

        Route::get('/addresses', [AddressController::class, 'index']);
        Route::post('/addresses', [AddressController::class, 'store']);
        Route::get('/addresses/{id}', [AddressController::class, 'show']);
        Route::put('/addresses/{id}', [AddressController::class, 'update']);
        Route::delete('/addresses/{id}', [AddressController::class, 'destroy']);
        Route::patch('/addresses/{id}/default', [AddressController::class, 'setDefault']);
    });

    // Customer Cart Persistence
    Route::prefix('cart')->middleware('auth:sanctum')->group(function () {
        Route::get('/', [CartController::class, 'index']);
        Route::post('/merge', [CartController::class, 'merge']);
        Route::put('/items', [CartController::class, 'upsertItem']);
        Route::delete('/items', [CartController::class, 'removeItem']);
        Route::delete('/', [CartController::class, 'clear']);
    });

    // Customer Wishlist Persistence
    Route::prefix('wishlist')->middleware('auth:sanctum')->group(function () {
        Route::get('/', [WishlistController::class, 'index']);
        Route::post('/', [WishlistController::class, 'store']);
        Route::delete('/{productId}', [WishlistController::class, 'destroy']);
        Route::delete('/', [WishlistController::class, 'clear']);
    });

    // Customer Orders & Checkout (COD)
    Route::prefix('orders')->middleware('auth:sanctum')->group(function () {
        Route::get('/', [OrderController::class, 'index']);
        Route::post('/', [OrderController::class, 'store']);
        Route::get('/{orderNumber}', [OrderController::class, 'show']);
        Route::post('/{id}/cancel', [OrderController::class, 'cancel']);
    });
});
