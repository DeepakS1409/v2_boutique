import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { AdminProvider } from '@/context/AdminContext';
import './AdminLayout.css';

const ADMIN_LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: ShoppingBag },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Orders', to: '/admin/orders', icon: Package },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

function getPageTitle(pathname: string): string {
  const match = ADMIN_LINKS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  return match?.label ?? 'Admin Dashboard';
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { adminUser, logoutAdmin } = useAdminAuth();

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  return (
    <AdminProvider>
      <div className="v2-admin-shell">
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  className="font-display"
                  style={{ fontSize: '1.2rem', letterSpacing: '0.2em', textTransform: 'uppercase' }}
                >
                  V2 BOUTIQUE
                </span>
                {sidebarOpen && (
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Close admin menu"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              <span className="type-caption text-muted">Admin Portal</span>
            </div>

            <nav className="v2-admin-nav">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `v2-admin-nav__link ${isActive ? 'v2-admin-nav__link--active' : ''}`.trim()
                    }
                  >
                    <Icon size={16} strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-1)',
              paddingTop: 'var(--space-4)',
              borderTop: '1px solid var(--color-border-subtle)',
            }}
          >
            <Link
              to="/"
              onClick={() => setSidebarOpen(false)}
              className="v2-admin-nav__link"
            >
              <ArrowLeft size={16} strokeWidth={1.5} />
              <span>Back to Store</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="v2-admin-nav__link"
              style={{ color: 'var(--color-error)' }}
            >
              <LogOut size={16} strokeWidth={1.5} />
              <span>Logout</span>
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
              <h1 className="type-h2">{getPageTitle(pathname)}</h1>
              <Badge variant="accent">Authorized Admin</Badge>
            </div>

            <div className="v2-admin-profile">
              <div style={{ textAlign: 'right' }}>
                <div className="type-body-sm">{adminUser?.email ?? 'Administrator'}</div>
                <div className="type-caption text-muted">Midnight Atelier</div>
              </div>
              <div className="v2-admin-avatar" aria-hidden="true">
                V2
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
