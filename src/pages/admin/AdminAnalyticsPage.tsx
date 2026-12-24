import { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui';
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
} from '@/services/adminDashboardService';

export function AdminAnalyticsPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load analytics data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="v2-admin-card" aria-busy="true">
        <p style={{ color: 'var(--admin-text-muted)' }}>Loading sales analytics...</p>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="v2-admin-card" role="alert">
        <div className="v2-admin-alert v2-admin-alert--error">
          {error ?? 'Analytics data is unavailable.'}
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadAnalytics()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const avgOrderValue =
    summary.metrics.totalOrders > 0
      ? summary.metrics.totalSales / summary.metrics.totalOrders
      : 0;

  return (
    <>
      <div className="v2-admin-stats">
        <div className="v2-admin-card">
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            Gross Revenue
          </span>
          <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {formatMoney(summary.metrics.totalSales)}
          </strong>
        </div>

        <div className="v2-admin-card">
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            Average Order Value
          </span>
          <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {formatMoney(avgOrderValue)}
          </strong>
        </div>

        <div className="v2-admin-card">
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            Delivered Orders
          </span>
          <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {summary.orderStatusSummary.delivered ?? 0}
          </strong>
        </div>

        <div className="v2-admin-card">
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            Low Stock SKUs
          </span>
          <strong style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {summary.lowStockAlerts.length}
          </strong>
        </div>
      </div>

      <div className="v2-admin-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <BarChart3 size={18} style={{ color: 'var(--admin-accent)' }} />
            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Daily Sales Breakdown (Last 7 Days)</h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadAnalytics()}
          >
            Refresh
          </Button>
        </div>

        <div className="v2-admin-table-wrap">
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Orders</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {summary.salesOverview.map((day) => (
                <tr key={day.date}>
                  <td>{day.date}</td>
                  <td>{day.label}</td>
                  <td>{day.orders}</td>
                  <td><strong>{formatMoney(day.sales)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
