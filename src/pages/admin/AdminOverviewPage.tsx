import { Link } from 'react-router-dom';
import { Badge, Button } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';

export function AdminOverviewPage() {
  const { products, orders, customers, settings } = useAdmin();

  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= settings.lowStockThreshold
  ).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <>
      <div
        role="note"
        style={{
          padding: 'var(--space-4)',
          backgroundColor: 'var(--color-secondary-soft)',
          border: '1px solid var(--color-primary)',
          fontSize: 'var(--text-body-sm)',
          color: 'var(--color-text-primary)',
        }}
      >
        <strong>Development Preview:</strong> All numbers, orders, and customer records shown here
        are sample data for UI testing. No live database is connected.
      </div>

      {/* Stat Cards */}
      <div className="v2-admin-stats">
        <div className="v2-admin-card">
          <span className="type-overline text-muted">Total Products</span>
          <strong className="type-display-lg">{products.length}</strong>
          <span className="type-caption text-secondary">Sample catalogue items</span>
        </div>

        <div className="v2-admin-card">
          <span className="type-overline text-muted">Total Orders</span>
          <strong className="type-display-lg">{orders.length}</strong>
          <span className="type-caption text-secondary">Sample orders</span>
        </div>

        <div className="v2-admin-card">
          <span className="type-overline text-muted">Total Customers</span>
          <strong className="type-display-lg">{customers.length}</strong>
          <span className="type-caption text-secondary">Sample profiles</span>
        </div>

        <div className="v2-admin-card">
          <span className="type-overline text-muted">Low Stock Products</span>
          <strong className="type-display-lg" style={{ color: 'var(--color-warning)' }}>
            {lowStockCount + outOfStockCount}
          </strong>
          <span className="type-caption text-secondary">
            {outOfStockCount} out of stock · {lowStockCount} low
          </span>
        </div>

        <div className="v2-admin-card">
          <span className="type-overline text-muted">Total Sales (Sample)</span>
          <strong className="type-display-lg" style={{ color: 'var(--color-secondary)' }}>
            {formatMoney(totalSales)}
          </strong>
          <span className="type-caption text-secondary">From sample orders</span>
        </div>
      </div>

      {/* Best-selling Products (Sample) */}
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
          <h2 className="type-h3">Best-Selling Products (Sample)</h2>
          <Link to="/admin/products">
            <Button variant="outline" size="sm">
              Manage Products
            </Button>
          </Link>
        </div>

        <div className="v2-admin-table-wrap" style={{ border: 0 }}>
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {products.slice(0, 4).map((product) => (
                <tr key={product.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        style={{ width: '2.75rem', height: '3.5rem', objectFit: 'cover' }}
                      />
                      <strong>{product.name}</strong>
                    </div>
                  </td>
                  <td>{product.category}</td>
                  <td>{formatMoney(product.sellingPrice)}</td>
                  <td>{product.stock}</td>
                  <td>
                    <Badge variant="accent">{product.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Orders */}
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
          <h2 className="type-h3">Recent Orders (Sample)</h2>
          <Link to="/admin/orders">
            <Button variant="outline" size="sm">
              Manage Orders
            </Button>
          </Link>
        </div>

        <div className="v2-admin-table-wrap" style={{ border: 0 }}>
          <table className="v2-admin-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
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
      </div>
    </>
  );
}
