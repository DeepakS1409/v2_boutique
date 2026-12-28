import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  PackageCheck,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Divider, Input, OrderItemThumb } from '@/components/ui';
import {
  createDirectOrder,
  fetchAdminOrders,
  fetchDirectOrderOptions,
  markAdminOrderPaid,
  updateAdminOrderStatus,
  type AdminOrderDto,
  type AdminOrderLineItem,
  type AdminWorkflowStatus,
  type DirectOrderCustomerOption,
  type DirectOrderProductOption,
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

interface DirectLineDraft {
  productId: string;
  size: string;
  colour: string;
  quantity: number;
}

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Lightbox state
  const [lightboxState, setLightboxState] = useState<{
    orderNumber: string;
    items: AdminOrderLineItem[];
    activeIndex: number;
  } | null>(null);

  // Direct order state
  const [showDirectModal, setShowDirectModal] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [customers, setCustomers] = useState<DirectOrderCustomerOption[]>([]);
  const [products, setProducts] = useState<DirectOrderProductOption[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState('custom');
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    mobileNumber: '',
    houseFlat: '',
    street: '',
    area: '',
    city: '',
    state: '',
    pinCode: '',
    landmark: '',
  });
  const [lineDrafts, setLineDrafts] = useState<DirectLineDraft[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'prepaid'>('cod');
  const [creatingDirect, setCreatingDirect] = useState(false);
  const [directError, setDirectError] = useState('');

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

  useEffect(() => {
    if (!lightboxState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxState(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleOpenDirectModal = async () => {
    setShowDirectModal(true);
    setDirectError('');
    setLoadingOptions(true);
    try {
      const opts = await fetchDirectOrderOptions();
      setCustomers(opts.customers);
      setProducts(opts.products);
      const firstCust = opts.customers[0];
      if (firstCust) {
        setSelectedCustomerId(firstCust.id);
        const defAddr = firstCust.addresses.find((a) => a.isDefault) ?? firstCust.addresses[0];
        if (defAddr) {
          setSelectedAddressId(defAddr.id);
          setAddressForm({
            fullName: defAddr.fullName,
            mobileNumber: defAddr.mobileNumber,
            houseFlat: defAddr.houseFlat,
            street: defAddr.street,
            area: defAddr.area,
            city: defAddr.city,
            state: defAddr.state,
            pinCode: defAddr.pinCode,
            landmark: defAddr.landmark ?? '',
          });
        } else {
          setSelectedAddressId('custom');
          setAddressForm({
            fullName: firstCust.name ?? '',
            mobileNumber: firstCust.mobileNumber ?? '',
            houseFlat: '',
            street: '',
            area: '',
            city: '',
            state: '',
            pinCode: '',
            landmark: '',
          });
        }
      }
      const firstProd = opts.products[0];
      if (firstProd) {
        const firstVar = firstProd.variants[0];
        setLineDrafts([
          {
            productId: firstProd.id,
            size: firstVar?.size ?? 'One Size',
            colour: firstVar?.colourName ?? 'Signature',
            quantity: 1,
          },
        ]);
      } else {
        setLineDrafts([]);
      }
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : 'Could not load customers or products.'
      );
    } finally {
      setLoadingOptions(false);
    }
  };

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) return;
    const defAddr = cust.addresses.find((a) => a.isDefault) ?? cust.addresses[0];
    if (defAddr) {
      setSelectedAddressId(defAddr.id);
      setAddressForm({
        fullName: defAddr.fullName,
        mobileNumber: defAddr.mobileNumber,
        houseFlat: defAddr.houseFlat,
        street: defAddr.street,
        area: defAddr.area,
        city: defAddr.city,
        state: defAddr.state,
        pinCode: defAddr.pinCode,
        landmark: defAddr.landmark ?? '',
      });
    } else {
      setSelectedAddressId('custom');
      setAddressForm({
        fullName: cust.name ?? '',
        mobileNumber: cust.mobileNumber ?? '',
        houseFlat: '',
        street: '',
        area: '',
        city: '',
        state: '',
        pinCode: '',
        landmark: '',
      });
    }
  };

  const handleSavedAddressSelect = (addressId: string) => {
    setSelectedAddressId(addressId);
    if (addressId === 'custom') return;
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const addr = cust?.addresses.find((a) => a.id === addressId);
    if (!addr) return;
    setAddressForm({
      fullName: addr.fullName,
      mobileNumber: addr.mobileNumber,
      houseFlat: addr.houseFlat,
      street: addr.street,
      area: addr.area,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
      landmark: addr.landmark ?? '',
    });
  };

  const handleSubmitDirectOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (creatingDirect) return;
    setDirectError('');

    if (!selectedCustomerId) {
      return setDirectError('Please select a customer.');
    }
    if (lineDrafts.length === 0) {
      return setDirectError('Please add at least one product.');
    }
    if (
      !addressForm.fullName.trim() ||
      !addressForm.mobileNumber.trim() ||
      !addressForm.houseFlat.trim() ||
      !addressForm.street.trim() ||
      !addressForm.area.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !addressForm.pinCode.trim()
    ) {
      return setDirectError('Please complete all required delivery address fields.');
    }

    setCreatingDirect(true);
    try {
      const created = await createDirectOrder({
        customerId: selectedCustomerId,
        address: addressForm,
        items: lineDrafts.map((line) => {
          const prod = products.find((p) => p.id === line.productId);
          return {
            product_id: line.productId,
            slug: prod?.slug,
            size: line.size,
            colour: line.colour,
            quantity: line.quantity,
          };
        }),
        paymentMethod,
        idempotencyKey: `direct_${selectedCustomerId}_${Date.now()}`,
      });

      setOrders((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
      setShowDirectModal(false);
      setFeedback({
        type: 'success',
        text: `Direct order ${created.orderNumber} created successfully.`,
      });
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : 'Could not create direct order.'
      );
    } finally {
      setCreatingDirect(false);
    }
  };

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

  const handleMarkPaid = async (order: AdminOrderDto) => {
    if (markingPaidId || order.paymentStatus === 'paid') return;
    setMarkingPaidId(order.id);
    setFeedback(null);
    try {
      const updated = await markAdminOrderPaid(order.id);
      setOrders((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      );
      setFeedback({
        type: 'success',
        text: `Payment verified and marked as Paid for ${updated.orderNumber}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not mark order as paid.',
      });
    } finally {
      setMarkingPaidId(null);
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

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);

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
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} />}
            onClick={() => void handleOpenDirectModal()}
          >
            Create Direct Order
          </Button>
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

      {/* Selected Order Details Card */}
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--space-3)', fontSize: '0.875rem' }}>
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
              <strong>Status:</strong> {STATUS_DISPLAY[selectedOrder.orderStatus]}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <strong style={{ fontSize: '0.875rem' }}>Ordered Items</strong>
            {selectedOrder.items.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr auto',
                  gap: 'var(--space-3)',
                  alignItems: 'center',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid var(--admin-border)',
                }}
              >
                <OrderItemThumb
                  src={item.image}
                  alt={item.name}
                  size="sm"
                  onClick={() =>
                    setLightboxState({
                      orderNumber: selectedOrder.orderNumber,
                      items: selectedOrder.items,
                      activeIndex: idx,
                    })
                  }
                />
                <div style={{ fontSize: '0.875rem' }}>
                  <strong>{item.name}</strong>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                    Size: {item.size} · Colour: {item.colour} · Qty: {item.quantity}
                  </div>
                </div>
                <strong style={{ fontSize: '0.875rem' }}>{formatMoney(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <p style={{ fontSize: '0.875rem' }}>
            <strong>Subtotal:</strong> {formatMoney(selectedOrder.subtotal)} ·{' '}
            <strong>Delivery:</strong> {formatMoney(selectedOrder.deliveryCharge)} ·{' '}
            <strong>Total:</strong> {formatMoney(selectedOrder.totalAmount)}
          </p>
          {selectedOrder.estimatedDeliveryDate || selectedOrder.createdAt ? (
            <p style={{ fontSize: '0.875rem' }}>
              <strong>Estimated Delivery:</strong>{' '}
              {new Date(
                selectedOrder.estimatedDeliveryDate ??
                  new Date(
                    new Date(selectedOrder.createdAt as string).getTime() + 7 * 86400000
                  ).toISOString()
              ).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          ) : null}
        </div>
      )}

      {/* Orders Table */}
      {orders.length === 0 ? (
        <div className="v2-admin-card">
          <p style={{ fontSize: '0.875rem', color: 'var(--admin-text-muted)' }}>
            No orders have been placed yet. Create a direct order or wait for customer orders.
          </p>
        </div>
      ) : (
        <div className="v2-admin-table-wrap">
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Product</th>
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
              {orders.map((order) => {
                const primaryItem = order.items[0];
                const extraCount = Math.max(0, order.items.length - 1);
                return (
                  <tr key={order.id}>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <OrderItemThumb
                          src={primaryItem?.image}
                          alt={primaryItem?.name ?? order.orderNumber}
                          size="sm"
                          onClick={
                            order.items.length > 0
                              ? () =>
                                  setLightboxState({
                                    orderNumber: order.orderNumber,
                                    items: order.items,
                                    activeIndex: 0,
                                  })
                              : undefined
                          }
                        />
                        {extraCount > 0 && (
                          <Badge variant="outline">+{extraCount}</Badge>
                        )}
                      </div>
                    </td>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>{order.customerName}</td>
                    <td>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString()
                        : '—'}
                    </td>
                    <td style={{ color: 'var(--admin-text-muted)', maxWidth: '15rem' }}>
                      {order.itemsSummary}
                    </td>
                    <td>
                      <strong>{formatMoney(order.totalAmount)}</strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
                        <Badge variant={order.paymentStatus === 'paid' ? 'accent' : 'outline'}>
                          {order.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                        </Badge>
                        {order.paymentStatus !== 'paid' && order.orderStatus !== 'cancelled' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={Boolean(markingPaidId)}
                            onClick={() => void handleMarkPaid(order)}
                          >
                            {markingPaidId === order.id ? 'Saving...' : 'Mark as Paid'}
                          </Button>
                        )}
                      </div>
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Image Lightbox */}
      {lightboxState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Product image preview for ${lightboxState.orderNumber}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxState(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            backgroundColor: 'rgba(17, 24, 39, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 'var(--space-4)',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '34rem',
              padding: 'var(--space-5)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-4)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                  {lightboxState.orderNumber}
                </div>
                <strong style={{ fontSize: '1rem' }}>
                  {lightboxState.items[lightboxState.activeIndex]?.name ?? 'Product Image'}
                </strong>
              </div>
              <button
                type="button"
                aria-label="Close image preview"
                onClick={() => setLightboxState(null)}
                style={{
                  width: '2.25rem',
                  height: '2.25rem',
                  borderRadius: '6px',
                  border: '1px solid var(--admin-border)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                aspectRatio: '3 / 4',
                maxHeight: '60vh',
                width: '100%',
                overflow: 'hidden',
                borderRadius: '6px',
                backgroundColor: '#F3F4F6',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {lightboxState.items[lightboxState.activeIndex]?.image ? (
                <img
                  src={lightboxState.items[lightboxState.activeIndex].image}
                  alt={lightboxState.items[lightboxState.activeIndex].name}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
                  No product image available
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.8125rem', color: 'var(--admin-text-muted)' }}>
              Size: {lightboxState.items[lightboxState.activeIndex]?.size} · Colour:{' '}
              {lightboxState.items[lightboxState.activeIndex]?.colour} · Qty:{' '}
              {lightboxState.items[lightboxState.activeIndex]?.quantity}
            </div>

            {lightboxState.items.length > 1 && (
              <div style={{ display: 'flex', gap: 'var(--space-2)', overflowX: 'auto' }}>
                {lightboxState.items.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '2px',
                      borderRadius: '6px',
                      border:
                        idx === lightboxState.activeIndex
                          ? '2px solid var(--admin-accent)'
                          : '2px solid transparent',
                    }}
                  >
                    <OrderItemThumb
                      src={item.image}
                      alt={item.name}
                      size="sm"
                      onClick={() =>
                        setLightboxState((prev) =>
                          prev ? { ...prev, activeIndex: idx } : prev
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Direct Order Modal */}
      {showDirectModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Direct Order"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDirectModal(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            backgroundColor: 'rgba(17, 24, 39, 0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: 'var(--space-4)',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '46rem',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 'var(--space-6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Create Direct Order</h2>
              <button
                type="button"
                aria-label="Close direct order dialog"
                onClick={() => setShowDirectModal(false)}
                style={{
                  width: '2.25rem',
                  height: '2.25rem',
                  borderRadius: '6px',
                  border: '1px solid var(--admin-border)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {directError && (
              <div className="v2-admin-alert v2-admin-alert--error" role="alert">
                {directError}
              </div>
            )}

            {loadingOptions ? (
              <p style={{ color: 'var(--admin-text-muted)' }}>
                Loading customers and active products...
              </p>
            ) : customers.length === 0 ? (
              <p style={{ color: 'var(--admin-text-muted)' }}>
                No registered customer accounts found in MongoDB yet.
              </p>
            ) : (
              <form onSubmit={handleSubmitDirectOrder} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div>
                  <label className="v2-field__label" htmlFor="direct-customer">
                    1. Select Customer
                  </label>
                  <select
                    id="direct-customer"
                    className="v2-field__input"
                    value={selectedCustomerId}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.email}{c.mobileNumber ? ` · ${c.mobileNumber}` : ''})
                      </option>
                    ))}
                  </select>
                </div>

                {activeCustomer && activeCustomer.addresses.length > 0 && (
                  <div>
                    <label className="v2-field__label" htmlFor="direct-address-select">
                      Saved Customer Address
                    </label>
                    <select
                      id="direct-address-select"
                      className="v2-field__input"
                      value={selectedAddressId}
                      onChange={(e) => handleSavedAddressSelect(e.target.value)}
                    >
                      {activeCustomer.addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.fullName} — {a.houseFlat}, {a.street}, {a.city} ({a.pinCode})
                        </option>
                      ))}
                      <option value="custom">Enter custom delivery address</option>
                    </select>
                  </div>
                )}

                <div className="v2-admin-form-grid">
                  <Input
                    label="Recipient Name"
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                    required
                  />
                  <Input
                    label="Mobile Number"
                    value={addressForm.mobileNumber}
                    onChange={(e) => setAddressForm({ ...addressForm, mobileNumber: e.target.value })}
                    required
                  />
                  <Input
                    label="House / Flat"
                    value={addressForm.houseFlat}
                    onChange={(e) => setAddressForm({ ...addressForm, houseFlat: e.target.value })}
                    required
                  />
                  <Input
                    label="Street"
                    value={addressForm.street}
                    onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                    required
                  />
                  <Input
                    label="Area"
                    value={addressForm.area}
                    onChange={(e) => setAddressForm({ ...addressForm, area: e.target.value })}
                    required
                  />
                  <Input
                    label="City"
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    required
                  />
                  <Input
                    label="State"
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    required
                  />
                  <Input
                    label="PIN Code"
                    value={addressForm.pinCode}
                    onChange={(e) => setAddressForm({ ...addressForm, pinCode: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                    <span className="v2-field__label">2. Products</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus size={14} />}
                      onClick={() => {
                        const firstProd = products[0];
                        if (!firstProd) return;
                        const firstVar = firstProd.variants[0];
                        setLineDrafts((prev) => [
                          ...prev,
                          {
                            productId: firstProd.id,
                            size: firstVar?.size ?? 'One Size',
                            colour: firstVar?.colourName ?? 'Signature',
                            quantity: 1,
                          },
                        ]);
                      }}
                    >
                      Add Item
                    </Button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    {lineDrafts.map((line, index) => {
                      const prod = products.find((p) => p.id === line.productId);
                      const sizes = Array.from(
                        new Set((prod?.variants ?? []).map((v) => v.size))
                      );
                      const colours = Array.from(
                        new Set((prod?.variants ?? []).map((v) => v.colourName))
                      );
                      return (
                        <div
                          key={index}
                          className="v2-direct-item-row"
                        >
                          <OrderItemThumb
                            src={prod?.image}
                            alt={prod?.name ?? 'Product'}
                            size="sm"
                          />
                          <select
                            className="v2-field__input"
                            value={line.productId}
                            onChange={(e) => {
                              const nextProd = products.find((p) => p.id === e.target.value);
                              const nextVar = nextProd?.variants[0];
                              setLineDrafts((prev) =>
                                prev.map((row, idx) =>
                                  idx === index
                                    ? {
                                        ...row,
                                        productId: e.target.value,
                                        size: nextVar?.size ?? 'One Size',
                                        colour: nextVar?.colourName ?? 'Signature',
                                      }
                                    : row
                                )
                              );
                            }}
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({formatMoney(p.price)} · {p.stockQuantity} in stock)
                              </option>
                            ))}
                          </select>

                          <select
                            className="v2-field__input"
                            value={line.size}
                            onChange={(e) =>
                              setLineDrafts((prev) =>
                                prev.map((row, idx) =>
                                  idx === index ? { ...row, size: e.target.value } : row
                                )
                              )
                            }
                          >
                            {(sizes.length > 0 ? sizes : ['One Size']).map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>

                          <select
                            className="v2-field__input"
                            value={line.colour}
                            onChange={(e) =>
                              setLineDrafts((prev) =>
                                prev.map((row, idx) =>
                                  idx === index ? { ...row, colour: e.target.value } : row
                                )
                              )
                            }
                          >
                            {(colours.length > 0 ? colours : ['Signature']).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            min={1}
                            max={Math.min(10, prod?.stockQuantity ?? 10)}
                            className="v2-field__input"
                            value={line.quantity}
                            onChange={(e) =>
                              setLineDrafts((prev) =>
                                prev.map((row, idx) =>
                                  idx === index
                                    ? {
                                        ...row,
                                        quantity: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                                      }
                                    : row
                                )
                              )
                            }
                          />

                          <button
                            type="button"
                            aria-label="Remove item"
                            disabled={lineDrafts.length <= 1}
                            onClick={() =>
                              setLineDrafts((prev) => prev.filter((_, idx) => idx !== index))
                            }
                            style={{
                              width: '2.25rem',
                              height: '2.25rem',
                              display: 'grid',
                              placeItems: 'center',
                              color: 'var(--color-error)',
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="v2-field__label" htmlFor="direct-payment">
                    3. Payment Method
                  </label>
                  <select
                    id="direct-payment"
                    className="v2-field__input"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cod' | 'prepaid')}
                  >
                    <option value="cod">Cash on Delivery (COD)</option>
                    <option value="prepaid">Prepaid / Paid</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => setShowDirectModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={creatingDirect}
                  >
                    {creatingDirect ? 'Creating Order...' : 'Create Order'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
