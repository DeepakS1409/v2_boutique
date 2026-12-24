import { useCallback, useEffect, useState } from 'react';
import { CreditCard, RefreshCw } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import {
  fetchAdminDashboardSummary,
  type AdminPaymentRecord,
} from '@/services/adminDashboardService';

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminDashboardSummary();
      setPayments(data.payments);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load payment records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="v2-admin-card" aria-busy="true">
        <p style={{ color: 'var(--admin-text-muted)' }}>Loading payment transactions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="v2-admin-card" role="alert">
        <div className="v2-admin-alert v2-admin-alert--error">{error}</div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadPayments()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="v2-admin-card" style={{ padding: 0 }}>
      <div
        style={{
          padding: 'var(--space-5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--admin-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <CreditCard size={18} style={{ color: 'var(--admin-accent)' }} />
          <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Payments &amp; Settlements</h2>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw size={14} />}
          onClick={() => void loadPayments()}
        >
          Refresh
        </Button>
      </div>

      {payments.length === 0 ? (
        <div style={{ padding: 'var(--space-6)', color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
          No payment transactions have been recorded yet.
        </div>
      ) : (
        <div className="v2-admin-table-wrap" style={{ border: 0 }}>
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Reference</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td style={{ textTransform: 'uppercase' }}>{payment.provider}</td>
                  <td>{payment.providerPaymentId ?? payment.orderId}</td>
                  <td><strong>{formatMoney(payment.amount)}</strong></td>
                  <td>
                    <Badge variant="accent">{payment.status}</Badge>
                  </td>
                  <td>
                    {payment.createdAt
                      ? new Date(payment.createdAt).toLocaleDateString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
