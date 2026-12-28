import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { AdminProvider } from '@/context/AdminContext';
import './AdminLayout.css';

const ADMIN_LINKS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: ShoppingBag },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Orders', to: '/admin/orders', icon: Package },
  { label: 'Shipping Labels', to: '/admin/shipping-labels', icon: Tag },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

function getPageTitle(pathname: string): string {
  const match = ADMIN_LINKS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  return match?.label ?? 'Dashboard';
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { adminUser, logoutAdmin } = useAdminAuth();

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/admin/products?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const initials = (adminUser?.name || adminUser?.email || 'V2')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AdminProvider>
      <div
        className={`v2-admin-shell ${collapsed ? 'v2-admin-shell--collapsed' : ''}`.trim()}
      >
        {sidebarOpen && (
          <div
            className="v2-admin-backdrop v2-admin-backdrop--open"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={`v2-admin-sidebar ${sidebarOpen ? 'v2-admin-sidebar--open' : ''}`.trim()}
          aria-label="Admin navigation"
        >
          <div>
            <div className="v2-admin-brand">
              <div className="v2-admin-brand__mark">
                <span className="v2-admin-brand__logo">V2</span>
                <div className="v2-admin-brand__text">
                  <span className="v2-admin-brand__name">V2 BOUTIQUE</span>
                  <span className="v2-admin-brand__sub">Seller Panel</span>
                </div>
              </div>

              <button
                type="button"
                className="v2-admin-collapse-btn"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
              </button>

              {sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close admin menu"
                  style={{ color: 'var(--admin-text)' }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <nav className="v2-admin-nav">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={collapsed ? item.label : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `v2-admin-nav__link ${isActive ? 'v2-admin-nav__link--active' : ''}`.trim()
                    }
                  >
                    <Icon size={17} strokeWidth={1.75} style={{ flexShrink: 0 }} />
                    <span className="v2-admin-nav__label">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              paddingTop: 'var(--space-3)',
              borderTop: '1px solid var(--admin-border)',
            }}
          >
            <Link
              to="/"
              title={collapsed ? 'Back to Store' : undefined}
              onClick={() => setSidebarOpen(false)}
              className="v2-admin-nav__link"
            >
              <ArrowLeft size={17} strokeWidth={1.75} style={{ flexShrink: 0 }} />
              <span className="v2-admin-nav__label">Back to Store</span>
            </Link>

            <button
              type="button"
              title={collapsed ? 'Logout' : undefined}
              onClick={() => void handleLogout()}
              className="v2-admin-nav__link"
              style={{ color: 'var(--color-error)' }}
            >
              <LogOut size={17} strokeWidth={1.75} style={{ flexShrink: 0 }} />
              <span className="v2-admin-nav__label">Logout</span>
            </button>
          </div>
        </aside>

        <div className="v2-admin-main">
          <header className="v2-admin-topbar">
            <div className="v2-admin-topbar__left">
              <button
                type="button"
                className="v2-admin-menu-btn"
                aria-label="Open admin navigation"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={18} />
              </button>
              <h1 className="v2-admin-topbar__title">{getPageTitle(pathname)}</h1>
            </div>

            <div className="v2-admin-topbar__right">
              <form className="v2-admin-search" onSubmit={handleSearchSubmit}>
                <Search size={15} style={{ color: 'var(--admin-text-muted)', flexShrink: 0 }} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, SKU..."
                  aria-label="Search admin catalogue"
                />
              </form>

              <Link
                to="/admin/inventory"
                className="v2-admin-icon-btn"
                aria-label="Inventory notifications"
                title="View low-stock alerts"
              >
                <Bell size={16} strokeWidth={1.75} />
              </Link>

              <div className="v2-admin-profile">
                <div className="v2-admin-profile-text" style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--admin-text)' }}>
                    {adminUser?.name ?? 'Super Admin'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--admin-text-muted)' }}>
                    {adminUser?.email ?? 'Authorized Admin'}
                  </div>
                </div>
                <div className="v2-admin-avatar" aria-hidden="true">
                  {initials}
                </div>
              </div>
            </div>
          </header>

          <main className="v2-admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminProvider>
  );
}
