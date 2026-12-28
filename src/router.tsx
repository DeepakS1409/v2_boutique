import { Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminProtectedRoute } from '@/components/admin/AdminProtectedRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { DevTestProtectedRoute } from '@/components/dev/DevTestProtectedRoute';
import { MainLayout } from '@/components/layout';
import { Container, Section } from '@/components/ui';
import { RouteErrorBoundary } from '@/components/ui/RouteErrorBoundary';
import { HomePage } from '@/pages/HomePage';
import { lazyWithRetry } from '@/utils/lazyWithRetry';

const CollectionsPage = lazyWithRetry(() =>
  import('@/pages/CollectionsPage').then((m) => ({
    default: m.CollectionsPage,
  }))
);
const ProductDetailPage = lazyWithRetry(() =>
  import('@/pages/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const WishlistPage = lazyWithRetry(() =>
  import('@/pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const DesignSystemPage = lazyWithRetry(() =>
  import('@/pages/DesignSystemPage').then((m) => ({
    default: m.DesignSystemPage,
  }))
);
const NotFoundPage = lazyWithRetry(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const TrackOrderPage = lazyWithRetry(() =>
  import('@/pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);

const LoginPage = lazyWithRetry(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazyWithRetry(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazyWithRetry(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazyWithRetry(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const AccountPage = lazyWithRetry(() =>
  import('@/pages/account/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const CheckoutPage = lazyWithRetry(() =>
  import('@/pages/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazyWithRetry(() =>
  import('@/pages/checkout/OrderConfirmationPage').then((m) => ({
    default: m.OrderConfirmationPage,
  }))
);
const DevTestLoginPage = lazyWithRetry(() =>
  import('@/pages/dev/DevTestLoginPage').then((m) => ({
    default: m.DevTestLoginPage,
  }))
);
const DevTestProtectedPage = lazyWithRetry(() =>
  import('@/pages/dev/DevTestProtectedPage').then((m) => ({
    default: m.DevTestProtectedPage,
  }))
);
const AdminLayout = lazyWithRetry(() =>
  import('@/pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminOverviewPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminProductsPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminCategoriesPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminInventoryPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminInventoryPage').then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminOrdersPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminShippingLabelsPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminShippingLabelsPage').then((m) => ({
    default: m.AdminShippingLabelsPage,
  }))
);
const AdminCustomersPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminSettingsPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminPaymentsPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({
    default: m.AdminPaymentsPage,
  }))
);
const AdminAnalyticsPage = lazyWithRetry(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({
    default: m.AdminAnalyticsPage,
  }))
);

function RouteFallback() {
  return (
    <Section surface="primary" spacing="lg">
      <Container size="sm" style={{ textAlign: 'center' }}>
        <p className="type-body text-secondary">Loading...</p>
      </Container>
    </Section>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'wishlist', element: <WishlistPage /> },
      { path: 'product/:slug', element: <ProductDetailPage /> },
      { path: 'design-system', element: <DesignSystemPage /> },
      {
        path: 'login',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <LoginPage />
          </Suspense>
        ),
      },
      {
        path: 'register',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <RegisterPage />
          </Suspense>
        ),
      },
      {
        path: 'forgot-password',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <ForgotPasswordPage />
          </Suspense>
        ),
      },
      {
        path: 'reset-password',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <ResetPasswordPage />
          </Suspense>
        ),
      },
      {
        path: 'account',
        element: (
          <ProtectedRoute>
            <Suspense fallback={<RouteFallback />}>
              <AccountPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: 'checkout',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <CheckoutPage />
          </Suspense>
        ),
      },
      {
        path: 'order-confirmation/:orderNumber',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <OrderConfirmationPage />
          </Suspense>
        ),
      },
      {
        path: 'track',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <TrackOrderPage />
          </Suspense>
        ),
      },
      {
        path: 'track/:code',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <TrackOrderPage />
          </Suspense>
        ),
      },
      {
        path: 'test-login',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <DevTestLoginPage />
          </Suspense>
        ),
      },
      {
        path: 'test-protected',
        element: (
          <DevTestProtectedRoute>
            <Suspense fallback={<RouteFallback />}>
              <DevTestProtectedPage />
            </Suspense>
          </DevTestProtectedRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/login',
    errorElement: <RouteErrorBoundary />,
    element: (
      <Suspense fallback={<RouteFallback />}>
        <AdminLoginPage />
      </Suspense>
    ),
  },
  {
    path: '/admin',
    errorElement: <RouteErrorBoundary />,
    element: (
      <AdminProtectedRoute>
        <Suspense fallback={<RouteFallback />}>
          <AdminLayout />
        </Suspense>
      </AdminProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminOverviewPage />
          </Suspense>
        ),
      },
      {
        path: 'products',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminProductsPage />
          </Suspense>
        ),
      },
      {
        path: 'categories',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminCategoriesPage />
          </Suspense>
        ),
      },
      {
        path: 'inventory',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminInventoryPage />
          </Suspense>
        ),
      },
      {
        path: 'orders',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminOrdersPage />
          </Suspense>
        ),
      },
      {
        path: 'shipping-labels',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminShippingLabelsPage />
          </Suspense>
        ),
      },
      {
        path: 'customers',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminCustomersPage />
          </Suspense>
        ),
      },
      {
        path: 'settings',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminSettingsPage />
          </Suspense>
        ),
      },
      {
        path: 'payments',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminPaymentsPage />
          </Suspense>
        ),
      },
      {
        path: 'analytics',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <AdminAnalyticsPage />
          </Suspense>
        ),
      },
    ],
  },
]);
