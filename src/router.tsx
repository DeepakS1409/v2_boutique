import { Suspense, lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminProtectedRoute } from '@/components/admin/AdminProtectedRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { DevTestProtectedRoute } from '@/components/dev/DevTestProtectedRoute';
import { MainLayout } from '@/components/layout';
import { Container, Section } from '@/components/ui';
import { CollectionsPage } from '@/pages/CollectionsPage';
import { DesignSystemPage } from '@/pages/DesignSystemPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { WishlistPage } from '@/pages/WishlistPage';

const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const AccountPage = lazy(() =>
  import('@/pages/account/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const CheckoutPage = lazy(() =>
  import('@/pages/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('@/pages/checkout/OrderConfirmationPage').then((m) => ({
    default: m.OrderConfirmationPage,
  }))
);
const DevTestLoginPage = lazy(() =>
  import('@/pages/dev/DevTestLoginPage').then((m) => ({
    default: m.DevTestLoginPage,
  }))
);
const DevTestProtectedPage = lazy(() =>
  import('@/pages/dev/DevTestProtectedPage').then((m) => ({
    default: m.DevTestProtectedPage,
  }))
);
const AdminLayout = lazy(() =>
  import('@/pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import('@/pages/admin/AdminInventoryPage').then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({
    default: m.AdminPaymentsPage,
  }))
);
const AdminAnalyticsPage = lazy(() =>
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
    element: (
      <Suspense fallback={<RouteFallback />}>
        <AdminLoginPage />
      </Suspense>
    ),
  },
  {
    path: '/admin',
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
