import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { AdminImageLightbox } from '@/components/admin/AdminImageLightbox';
import { Badge, Button, OrderItemThumb } from '@/components/ui';
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from '@/services/adminDashboardService';

const STATUS_LABELS: Record<string, string> = {
  pending: 'New / Pending',
  confirmed: 'Confirmed',
  accepted: 'Accepted',
  packed: 'Packed',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function AdminOverviewPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ title: string; subtitle?: string; url: string } | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load dashboard metrics from MongoDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="v2-admin-card" aria-busy="true">
        <p style={{ color: 'var(--admin-text-muted)' }}>Loading live dashboard metrics...</p>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="v2-admin-card" role="alert">
        <div className="v2-admin-alert v2-admin-alert--error">
          {error ?? 'Dashboard data is currently unavailable.'}
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadDashboard()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const maxDailySales = Math.max(
    1,
    ...summary.salesOverview.map((day) => day.sales)
  );

  return (
    <>
      {/* 1. KPI Summary Cards */}
      <div className="v2-admin-stats">
        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
              Total Sales
            </span>
            <IndianRupee size={16} style={{ color: 'var(--admin-accent)' }} />
          </div>
          <strong style={{ fontSize: '1.625rem', fontWeight: 600 }}>
            {formatMoney(summary.metrics.totalSales)}
          </strong>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
            From non-cancelled orders
          </span>
        </div>

        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
              Total Orders
            </span>
            <Package size={16} style={{ color: 'var(--admin-accent)' }} />
          </div>
          <strong style={{ fontSize: '1.625rem', fontWeight: 600 }}>
            {summary.metrics.totalOrders}
          </strong>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
            All recorded orders
          </span>
        </div>

        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
              Total Products
            </span>
            <ShoppingBag size={16} style={{ color: 'var(--admin-accent)' }} />
          </div>
          <strong style={{ fontSize: '1.625rem', fontWeight: 600 }}>
            {summary.metrics.totalProducts}
          </strong>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
            In MongoDB catalogue
          </span>
        </div>

        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
              Total Customers
            </span>
            <Users size={16} style={{ color: 'var(--admin-accent)' }} />
          </div>
          <strong style={{ fontSize: '1.625rem', fontWeight: 600 }}>
            {summary.metrics.totalCustomers}
          </strong>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
            Registered customer accounts
          </span>
        </div>
      </div>

      {/* 2. Sales Overview Chart & Order Status Summary */}
      <div className="v2-admin-grid-2">
        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Sales Overview (Last 7 Days)</h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                Daily order revenue from MongoDB
              </p>
            </div>
            <Link to="/admin/analytics">
              <Button variant="outline" size="sm">
                View Analytics
              </Button>
            </Link>
          </div>

          <div className="v2-chart-bars" role="img" aria-label="7-day sales bar chart">
            {summary.salesOverview.map((day) => {
              const heightPct = day.sales > 0 ? Math.max(10, Math.round((day.sales / maxDailySales) * 100)) : 4;
              return (
                <div key={day.date} className="v2-chart-col" title={`${day.date}: ${formatMoney(day.sales)} (${day.orders} orders)`}>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--admin-text-muted)' }}>
                    {day.sales > 0 ? formatMoney(day.sales) : '$0'}
                  </span>
                  <div
                    className="v2-chart-bar"
                    style={{
                      height: `${heightPct}%`,
                      opacity: day.sales > 0 ? 1 : 0.2,
                    }}
                  />
                  <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--admin-text-muted)' }}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Order Status Summary</h2>
            <Link to="/admin/orders">
              <Button variant="outline" size="sm">
                Manage Orders
              </Button>
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '6px',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid var(--admin-border)',
                }}
              >
                <span style={{ fontSize: '0.875rem' }}>{label}</span>
                <strong style={{ fontSize: '0.875rem' }}>
                  {summary.orderStatusSummary[key] ?? 0}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Recent Orders Table */}
      <div className="v2-admin-card" style={{ padding: 0 }}>
        <div
          style={{
            padding: 'var(--space-5)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Recent Orders</h2>
          <Link to="/admin/orders">
            <Button variant="outline" size="sm">
              View All Orders
            </Button>
          </Link>
        </div>

        {summary.recentOrders.length === 0 ? (
          <div style={{ padding: '0 var(--space-5) var(--space-5)', color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
            No orders have been placed yet.
          </div>
        ) : (
          <div className="v2-admin-table-wrap" style={{ border: 0 }}>
            <table className="v2-admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <OrderItemThumb
                        src={order.image}
                        alt={order.orderNumber}
                        size="sm"
                        onClick={
                          order.image
                            ? () =>
                                setPreview({
                                  title: order.orderNumber,
                                  subtitle: `Customer: ${order.customerName}`,
                                  url: order.image!,
                                })
                            : undefined
                        }
                      />
                    </td>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>{order.customerName}</td>
                    <td>{formatMoney(order.totalAmount)}</td>
                    <td>
                      <Badge variant="outline">{order.paymentStatus}</Badge>
                    </td>
                    <td>
                      <Badge variant="accent">{order.orderStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Best-Selling Products & Low-Stock Alerts */}
      <div className="v2-admin-grid-2">
        <div className="v2-admin-card" style={{ padding: 0 }}>
          <div
            style={{
              padding: 'var(--space-5)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Best-Selling Products</h2>
            <Link to="/admin/products">
              <Button variant="outline" size="sm">
                Products
              </Button>
            </Link>
          </div>

          {summary.bestSellingProducts.length === 0 ? (
            <div style={{ padding: '0 var(--space-5) var(--space-5)', color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
              No completed product sales recorded yet.
            </div>
          ) : (
            <div className="v2-admin-table-wrap" style={{ border: 0 }}>
              <table className="v2-admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Units Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.bestSellingProducts.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <OrderItemThumb
                            src={item.image}
                            alt={item.name}
                            size="sm"
                            onClick={
                              item.image
                                ? () =>
                                    setPreview({
                                      title: item.name,
                                      subtitle: `${item.unitsSold} units sold`,
                                      url: item.image,
                                    })
                                : undefined
                            }
                          />
                          <strong>{item.name}</strong>
                        </div>
                      </td>
                      <td>{item.unitsSold}</td>
                      <td>{formatMoney(item.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="v2-admin-card" style={{ padding: 0 }}>
          <div
            style={{
              padding: 'var(--space-5)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <AlertTriangle size={16} style={{ color: 'var(--color-warning)' }} />
              <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Low-Stock Alerts</h2>
            </div>
            <Link to="/admin/inventory">
              <Button variant="outline" size="sm">
                Inventory
              </Button>
            </Link>
          </div>

          {summary.lowStockAlerts.length === 0 ? (
            <div style={{ padding: '0 var(--space-5) var(--space-5)', color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
              All products currently have healthy stock levels.
            </div>
          ) : (
            <div className="v2-admin-table-wrap" style={{ border: 0 }}>
              <table className="v2-admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.lowStockAlerts.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <OrderItemThumb
                            src={item.image}
                            alt={item.name}
                            size="sm"
                            onClick={
                              item.image
                                ? () =>
                                    setPreview({
                                      title: item.name,
                                      subtitle: `${item.category} · ${item.stockQuantity} in stock`,
                                      url: item.image!,
                                    })
                                : undefined
                            }
                          />
                          <strong>{item.name}</strong>
                        </div>
                      </td>
                      <td>{item.category}</td>
                      <td>
                        <Badge variant={item.stockQuantity === 0 ? 'dark' : 'accent'}>
                          {item.stockQuantity === 0 ? 'Out of Stock' : `${item.stockQuantity} left`}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AdminImageLightbox
        open={Boolean(preview)}
        title={preview?.title ?? ''}
        subtitle={preview?.subtitle}
        images={preview ? [{ url: preview.url, label: preview.title }] : []}
        onClose={() => setPreview(null)}
      />
    </>
  );
}
