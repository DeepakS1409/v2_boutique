import { useState } from 'react';
import { Eye } from 'lucide-react';
import { Badge, Button, Divider } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminOrderRecord } from '@/data/adminSampleData';

const ORDER_STATUSES: AdminOrderRecord['orderStatus'][] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { orders, updateOrderStatus } = useAdmin();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <>
      <p className="type-body-sm text-secondary">
        Sample order list for UI testing. Payment statuses are read-only in this preview.
      </p>

      {selectedOrder && (
        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
            <div>
              <span className="type-overline text-accent">Order Details (Sample)</span>
              <h2 className="type-h3">{selectedOrder.orderNumber}</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedOrderId(null)}>
              Close
            </Button>
          </div>
          <Divider />
          <p className="type-body-sm">
            <strong>Customer:</strong> {selectedOrder.customerName} · <strong>City:</strong>{' '}
            {selectedOrder.deliveryCity}
          </p>
          <p className="type-body-sm text-secondary">
            <strong>Items:</strong> {selectedOrder.itemsSummary}
          </p>
          <p className="type-body-sm">
            <strong>Total:</strong> {formatMoney(selectedOrder.totalAmount)} ·{' '}
            <strong>Payment:</strong> {selectedOrder.paymentStatus}
          </p>
        </div>
      )}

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
              <th>Order Status</th>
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
                <td>{order.orderDate}</td>
                <td className="text-secondary">{order.itemsSummary}</td>
                <td>{formatMoney(order.totalAmount)}</td>
                <td>
                  <Badge variant="outline">{order.paymentStatus}</Badge>
                </td>
                <td>
                  <select
                    aria-label={`Order status for ${order.orderNumber}`}
                    value={order.orderStatus}
                    onChange={(e) =>
                      updateOrderStatus(
                        order.id,
                        e.target.value as AdminOrderRecord['orderStatus']
                      )
                    }
                    className="v2-field__input"
                    style={{ height: '2.35rem', width: 'auto' }}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <Button
                    variant="ghost"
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
    </>
  );
}
