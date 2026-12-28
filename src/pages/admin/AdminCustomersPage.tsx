import { useCallback, useEffect, useState } from 'react';
import { Eye, Search, Trash2, Users, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import {
  deactivateAdminCustomer,
  fetchAdminCustomerDetail,
  fetchAdminCustomers,
  type AdminCustomerDetailResponse,
  type AdminCustomerListResponse,
  type AdminCustomerSummary,
} from '@/services/adminCustomerService';

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [meta, setMeta] = useState<AdminCustomerListResponse['meta']>({
    current_page: 1,
    per_page: 15,
    total: 0,
    last_page: 1,
    total_registered: 0,
    active_count: 0,
    deactivated_count: 0,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'deactivated' | 'all'>('active');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<AdminCustomerDetailResponse | null>(null);

  const [confirmRemove, setConfirmRemove] = useState<AdminCustomerSummary | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAdminCustomers({
        q: debouncedSearch,
        status: statusFilter,
        page,
        perPage: 15,
      });
      setCustomers(result.customers);
      setMeta(result.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load customers from MongoDB.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const handleOpenDetail = async (customer: AdminCustomerSummary) => {
    setDetailLoading(true);
    setError('');
    try {
      const detail = await fetchAdminCustomerDetail(customer.id);
      setSelectedDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load customer profile.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove) return;
    setRemovingId(confirmRemove.id);
    setError('');
    setSuccess('');
    try {
      await deactivateAdminCustomer(confirmRemove.id);
      setSuccess(
        `Customer "${confirmRemove.name}" has been deactivated. Their existing orders and payment records are preserved.`
      );
      if (selectedDetail?.customer.id === confirmRemove.id) {
        setSelectedDetail(null);
      }
      setConfirmRemove(null);
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not deactivate customer.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <>
      {/* Summary + Search + Status Filter */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)',
              }}
            />
            <input
              type="search"
              placeholder="Search name, mobile, or email..."
              aria-label="Search customers"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="v2-field__input"
              style={{ paddingLeft: '2.25rem', width: '18rem' }}
            />
          </div>

          <select
            aria-label="Filter customers by account status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'active' | 'deactivated' | 'all');
              setPage(1);
            }}
            className="v2-field__input"
            style={{ width: 'auto' }}
          >
            <option value="active">Active Customers ({meta.active_count})</option>
            <option value="deactivated">Deactivated ({meta.deactivated_count})</option>
            <option value="all">All Registered ({meta.total_registered})</option>
          </select>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: '0.45rem 0.85rem',
            border: '1px solid var(--admin-border)',
            backgroundColor: 'var(--admin-surface)',
          }}
        >
          <Users size={15} />
          <span className="type-body-sm">
            Total Registered Customers: <strong>{meta.total_registered}</strong>
          </span>
        </div>
      </div>

      {error && (
        <div className="v2-admin-alert v2-admin-alert--error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="v2-admin-alert v2-admin-alert--success" role="status">
          {success}
        </div>
      )}

      {/* Remove Customer Confirmation Dialog */}
      {confirmRemove && (
        <div
          className="v2-admin-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-customer-title"
          style={{ borderColor: 'var(--color-error)' }}
        >
          <h2 id="remove-customer-title" className="type-h3">
            Remove Customer Account?
          </h2>
          <p className="type-body-sm text-secondary">
            Are you sure you want to remove <strong>{confirmRemove.name}</strong>? Their account will be
            deactivated and they will no longer be able to log in, while all existing orders and payment
            records remain safely preserved.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button
              variant="primary"
              size="md"
              disabled={removingId === confirmRemove.id}
              onClick={() => void handleConfirmRemove()}
            >
              {removingId === confirmRemove.id ? 'Deactivating...' : 'Confirm Remove'}
            </Button>
            <Button
              variant="outline"
              size="md"
              disabled={removingId === confirmRemove.id}
              onClick={() => setConfirmRemove(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Customer Profile & Order History Drawer/Card */}
      {(detailLoading || selectedDetail) && (
        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="type-h3">
              {detailLoading ? 'Loading customer profile...' : selectedDetail?.customer.name}
            </h2>
            <button
              type="button"
              aria-label="Close customer details"
              onClick={() => setSelectedDetail(null)}
              style={{ padding: '6px' }}
            >
              <X size={18} />
            </button>
          </div>

          {selectedDetail && (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
                  gap: 'var(--space-4)',
                }}
              >
                <div>
                  <div className="type-caption text-muted">Mobile Number</div>
                  <div className="type-body-sm">
                    <strong>{selectedDetail.customer.mobileNumber}</strong>
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">Email Address</div>
                  <div className="type-body-sm">
                    <strong>{selectedDetail.customer.email}</strong>
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">Registration Date</div>
                  <div className="type-body-sm">
                    <strong>{formatDate(selectedDetail.customer.registeredAt)}</strong>
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">Account Status</div>
                  <div>
                    <Badge variant={selectedDetail.customer.isActive ? 'accent' : 'dark'}>
                      <span
                        style={{
                          color: selectedDetail.customer.isActive
                            ? 'var(--color-success)'
                            : 'var(--color-error)',
                        }}
                      >
                        {selectedDetail.customer.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </Badge>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 'var(--space-3)' }}>
                <h3 className="type-h4" style={{ marginBottom: 'var(--space-2)' }}>
                  Order History ({selectedDetail.orders.length})
                </h3>
                {selectedDetail.orders.length === 0 ? (
                  <p className="type-body-sm text-muted">No orders placed yet.</p>
                ) : (
                  <div className="v2-admin-table-wrap">
                    <table className="v2-admin-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Order Date</th>
                          <th>Amount</th>
                          <th>Order Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedDetail.orders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.orderNumber}</strong>
                            </td>
                            <td>{formatDate(order.createdAt)}</td>
                            <td>{formatMoney(order.totalAmount)}</td>
                            <td>
                              <Badge variant="outline">{order.orderStatus}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Customers Table */}
      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Mobile Number</th>
              <th>Email Address</th>
              <th>Registration Date</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="type-body-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
                  Loading registered customers...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="type-body-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
                  No customers match the current filter.
                </td>
              </tr>
            ) : (
              customers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <button
                      type="button"
                      onClick={() => void handleOpenDetail(customer)}
                      style={{ textAlign: 'left', fontWeight: 600, color: 'var(--color-primary)' }}
                    >
                      {customer.name}
                    </button>
                    <div className="type-caption text-muted">
                      {customer.orderCount} order{customer.orderCount === 1 ? '' : 's'}
                    </div>
                  </td>
                  <td>{customer.mobileNumber}</td>
                  <td>{customer.email}</td>
                  <td className="text-muted">{formatDate(customer.registeredAt)}</td>
                  <td>
                    <Badge variant={customer.isActive ? 'accent' : 'dark'}>
                      <span
                        style={{
                          color: customer.isActive
                            ? 'var(--color-success)'
                            : 'var(--color-error)',
                        }}
                      >
                        {customer.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <button
                        type="button"
                        aria-label={`View profile for ${customer.name}`}
                        onClick={() => void handleOpenDetail(customer)}
                        style={{ padding: '6px', color: 'var(--color-text-secondary)' }}
                        title="View customer profile"
                      >
                        <Eye size={16} />
                      </button>
                      {customer.isActive && (
                        <button
                          type="button"
                          aria-label={`Remove ${customer.name}`}
                          onClick={() => setConfirmRemove(customer)}
                          style={{ padding: '6px', color: 'var(--color-error)' }}
                          title="Remove customer"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta.last_page > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
          }}
        >
          <span className="type-body-sm text-muted">
            Page {meta.current_page} of {meta.last_page} ({meta.total} customers)
          </span>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.current_page >= meta.last_page || loading}
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
