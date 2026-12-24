import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  PackageCheck,
  RefreshCw,
  Truck,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Divider } from '@/components/ui';
import {
  fetchAdminOrders,
  updateAdminOrderStatus,
  type AdminOrderDto,
  type AdminWorkflowStatus,
  type NextOrderActionStatus,
} from '@/services/adminOrderService';

interface NextActionConfig {
  label: string;
  nextStatus: NextOrderActionStatus;
}

const NEXT_ACTION_BY_STATUS: Partial<Record<AdminWorkflowStatus, NextActionConfig>> = {
  new: { label: 'Accept Order', nextStatus: 'accepted' },
  pending: { label: 'Accept Order', nextStatus: 'accepted' },
  confirmed: { label: 'Accept Order', nextStatus: 'accepted' },
  accepted: { label: 'Packed', nextStatus: 'packed' },
  packed: { label: 'Dispatch', nextStatus: 'dispatched' },
  dispatched: { label: 'Mark as Delivered', nextStatus: 'delivered' },
};

const STATUS_DISPLAY: Record<AdminWorkflowStatus, string> = {
  new: 'New',
  pending: 'New',
  confirmed: 'New',
  accepted: 'Accepted',
  packed: 'Packed',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminOrders();
      setOrders(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load orders from MongoDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleAdvanceStatus = async (order: AdminOrderDto) => {
    const nextAction = NEXT_ACTION_BY_STATUS[order.orderStatus];
    if (!nextAction || updatingOrderId) return;

    setUpdatingOrderId(order.id);
    setFeedback(null);

    try {
      const updated = await updateAdminOrderStatus(order.id, nextAction.nextStatus);
      setOrders((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      );
      setFeedback({
        type: 'success',
        text: `Order ${updated.orderNumber} updated to ${STATUS_DISPLAY[updated.orderStatus]}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not update order status. Please try again.',
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const renderActionControl = (order: AdminOrderDto) => {
    const nextAction = NEXT_ACTION_BY_STATUS[order.orderStatus];
    const isBusy = updatingOrderId === order.id;

    if (order.orderStatus === 'delivered') {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            color: 'var(--color-success)',
            fontSize: '0.8125rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={15} />
          <span>Completed</span>
        </span>
      );
    }

    if (order.orderStatus === 'cancelled') {
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            color: 'var(--color-error)',
            fontSize: '0.8125rem',
            fontWeight: 600,
          }}
        >
          <XCircle size={15} />
          <span>Cancelled</span>
        </span>
      );
    }

    if (!nextAction) return null;

    const icon =
      nextAction.nextStatus === 'packed' ? (
        <PackageCheck size={14} />
      ) : nextAction.nextStatus === 'dispatched' ? (
        <Truck size={14} />
      ) : nextAction.nextStatus === 'delivered' ? (
        <CheckCircle2 size={14} />
      ) : undefined;

    return (
      <Button
        type="button"
        variant="primary"
        size="sm"
        disabled={Boolean(updatingOrderId)}
        leftIcon={icon}
        onClick={() => void handleAdvanceStatus(order)}
      >
        {isBusy ? 'Updating...' : nextAction.label}
      </Button>
    );
  };

  if (loading) {
    return (
      <div className="v2-admin-card" aria-busy="true">
        <p style={{ color: 'var(--admin-text-muted)' }}>Loading orders...</p>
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
            onClick={() => void loadOrders()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--admin-text-muted)' }}>
          Process orders sequentially: Accept Order → Packed → Dispatch → Mark as Delivered.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw size={14} />}
          onClick={() => void loadOrders()}
        >
          Refresh Orders
        </Button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`v2-admin-alert ${
            feedback.type === 'error'
              ? 'v2-admin-alert--error'
              : 'v2-admin-alert--success'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {selectedOrder && (
        <div className="v2-admin-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 'var(--space-3)',
            }}
          >
            <div>
              <span className="type-overline" style={{ color: 'var(--admin-accent)' }}>
                Order Details
              </span>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>
                {selectedOrder.orderNumber}
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              {renderActionControl(selectedOrder)}
              <Button variant="outline" size="sm" onClick={() => setSelectedOrderId(null)}>
                Close
              </Button>
            </div>
          </div>
          <Divider />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)', fontSize: '0.875rem' }}>
            <div>
              <strong>Customer:</strong> {selectedOrder.customerName}
              {selectedOrder.customerMobile ? ` (${selectedOrder.customerMobile})` : ''}
            </div>
            <div>
              <strong>City:</strong> {selectedOrder.deliveryCity}
            </div>
            <div>
              <strong>Payment:</strong> {selectedOrder.paymentMethod.toUpperCase()} ({selectedOrder.paymentStatus})
            </div>
            <div>
              <strong>Current Status:</strong> {STATUS_DISPLAY[selectedOrder.orderStatus]}
            </div>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--admin-text-muted)' }}>
            <strong>Items:</strong> {selectedOrder.itemsSummary}
          </p>
          <p style={{ fontSize: '0.875rem' }}>
            <strong>Total:</strong> {formatMoney(selectedOrder.totalAmount)}
          </p>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="v2-admin-card">
          <p style={{ fontSize: '0.875rem', color: 'var(--admin-text-muted)' }}>
            No orders have been placed yet. Once customers complete checkout, orders will appear here for processing.
          </p>
        </div>
      ) : (
        <div className="v2-admin-table-wrap">
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.orderNumber}</strong>
                  </td>
                  <td>{order.customerName}</td>
                  <td>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td style={{ color: 'var(--admin-text-muted)', maxWidth: '16rem' }}>
                    {order.itemsSummary}
                  </td>
                  <td>
                    <strong>{formatMoney(order.totalAmount)}</strong>
                  </td>
                  <td>
                    <Badge variant="outline">{order.paymentStatus}</Badge>
                  </td>
                  <td>
                    <Badge
                      variant={
                        order.orderStatus === 'delivered' ? 'dark' : 'accent'
                      }
                    >
                      {STATUS_DISPLAY[order.orderStatus]}
                    </Badge>
                  </td>
                  <td>{renderActionControl(order)}</td>
                  <td>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Eye size={14} />}
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
