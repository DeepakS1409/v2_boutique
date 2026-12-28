import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Search, Shield, ShoppingBag, User, X } from 'lucide-react';
import { Container } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useDevTestAuth } from '@/context/DevTestAuthContext';
import { useWishlist } from '@/context/WishlistContext';
import './Header.css';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/collections' },
  { label: 'Outerwear', to: '/collections?category=Outerwear' },
  { label: 'Dresses', to: '/collections?category=Dresses' },
  { label: 'About Us', to: '/#story' },
];

function isNavItemActive(
  to: string,
  pathname: string,
  search: string,
  hash: string
): boolean {
  if (to === '/') {
    return pathname === '/' && hash !== '#story';
  }
  if (to === '/#story') {
    return pathname === '/' && hash === '#story';
  }
  if (to === '/collections') {
    const params = new URLSearchParams(search);
    return pathname === '/collections' && !params.get('category');
  }
  if (to.startsWith('/collections?category=')) {
    const targetCategory = decodeURIComponent(to.split('category=')[1] ?? '');
    const params = new URLSearchParams(search);
    return pathname === '/collections' && params.get('category') === targetCategory;
  }
  return pathname === to;
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { isAuthenticated: isDevAuthed, logout: devLogout } = useDevTestAuth();
  const { totalItems, openCart } = useCart();
  const { wishlistCount } = useWishlist();

  const handleDevLogout = () => {
    setMobileOpen(false);
    devLogout();
    navigate('/login', { replace: true });
  };

  const handleCustomerLogout = async () => {
    setMobileOpen(false);
    await signOut();
    navigate('/', { replace: true });
  };

  const customerDisplayName =
    user?.name?.trim() || user?.fullName?.trim() || 'Account';

  return (
    <>
      <header className="v2-header">
        <div className="v2-announcement" role="region" aria-label="Boutique announcement">
          <p className="v2-announcement__text">
            V2 BOUTIQUE · Standard Delivery ₹55 · 7-Day Estimated Delivery
          </p>
        </div>
        <Container className="v2-header__inner">
          <div className="v2-header__left">
            <button
              type="button"
              className="v2-header__menu-btn"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
            </button>

            <nav aria-label="Primary navigation" className="v2-header__nav">
              {NAV_ITEMS.map((item) => {
                const active = isNavItemActive(
                  item.to,
                  location.pathname,
                  location.search,
                  location.hash
                );
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`v2-header__link ${active ? 'v2-header__link--active' : ''}`.trim()}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <Link to="/" className="v2-header__brand" onClick={() => setMobileOpen(false)}>
            <span className="v2-header__wordmark">V2 BOUTIQUE</span>
            <span className="v2-header__submark">Luxury Fashion</span>
          </Link>

          <div className="v2-header__actions">
            <Link to="/collections" className="v2-header__icon-btn" aria-label="Search outfits">
              <Search size={18} strokeWidth={1.5} />
              <span className="v2-header__action-label type-overline">Search</span>
            </Link>
            <Link to="/wishlist" className="v2-header__icon-btn" aria-label={`Wishlist with ${wishlistCount} items`}>
              <span className="v2-header__icon-wrap">
                <Heart size={18} strokeWidth={1.5} />
                {wishlistCount > 0 ? (
                  <span className="v2-header__badge">{wishlistCount}</span>
                ) : null}
              </span>
              <span className="v2-header__action-label type-overline">
                Wishlist ({wishlistCount})
              </span>
            </Link>
            {isDevAuthed ? (
              <button
                type="button"
                className="v2-header__icon-btn"
                aria-label="Log Out"
                onClick={handleDevLogout}
              >
                <LogOut size={18} strokeWidth={1.5} />
                <span className="v2-header__action-label type-overline">Log Out</span>
              </button>
            ) : user ? (
              <>
                <Link
                  to="/account"
                  className="v2-header__icon-btn"
                  aria-label="My Account"
                >
                  <User size={18} strokeWidth={1.5} />
                  <span className="v2-header__action-label type-overline">
                    {customerDisplayName}
                  </span>
                </Link>
                <button
                  type="button"
                  className="v2-header__icon-btn v2-header__logout-btn"
                  aria-label="Logout"
                  onClick={() => void handleCustomerLogout()}
                >
                  <LogOut size={18} strokeWidth={1.5} />
                  <span className="v2-header__action-label type-overline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="v2-header__icon-btn"
                  aria-label="Login"
                >
                  <User size={18} strokeWidth={1.5} />
                  <span className="v2-header__action-label type-overline">Login</span>
                </Link>
                <Link
                  to="/register"
                  className="v2-header__icon-btn v2-header__signup-link"
                  aria-label="Sign Up"
                >
                  <span className="v2-header__action-label type-overline">Sign Up</span>
                </Link>
              </>
            )}
            <button
              type="button"
              className="v2-header__icon-btn"
              aria-label={`Cart with ${totalItems} items`}
              onClick={() => {
                if (!user) {
                  navigate(
                    `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent('/')}`
                  );
                  return;
                }
                openCart();
              }}
            >
              <span className="v2-header__icon-wrap">
                <ShoppingBag size={18} strokeWidth={1.5} />
                {totalItems > 0 ? (
                  <span className="v2-header__badge">{totalItems}</span>
                ) : null}
              </span>
              <span className="v2-header__action-label type-overline">
                Cart ({totalItems})
              </span>
            </button>
          </div>
        </Container>
      </header>

      {mobileOpen && (
        <div className="v2-mobile-drawer" role="dialog" aria-label="Mobile menu">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="v2-mobile-drawer__link"
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/wishlist"
            className="v2-mobile-drawer__link"
            onClick={() => setMobileOpen(false)}
          >
            Wishlist ({wishlistCount})
          </Link>
          <button
            type="button"
            className="v2-mobile-drawer__link"
            style={{ textAlign: 'left' }}
            onClick={() => {
              setMobileOpen(false);
              if (!user) {
                navigate(
                  `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent('/')}`
                );
                return;
              }
              openCart();
            }}
          >
            Cart ({totalItems})
          </button>
          {isDevAuthed ? (
            <button
              type="button"
              className="v2-mobile-drawer__link"
              style={{ textAlign: 'left' }}
              onClick={handleDevLogout}
            >
              Log Out
            </button>
          ) : user ? (
            <>
              <Link
                to="/account"
                className="v2-mobile-drawer__link"
                onClick={() => setMobileOpen(false)}
              >
                {customerDisplayName} (My Account)
              </Link>
              <button
                type="button"
                className="v2-mobile-drawer__link"
                style={{ textAlign: 'left' }}
                onClick={() => void handleCustomerLogout()}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="v2-mobile-drawer__link"
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="v2-mobile-drawer__link"
                onClick={() => setMobileOpen(false)}
              >
                Sign Up
              </Link>
            </>
          )}
          <Link
            to="/admin/login"
            className="v2-mobile-drawer__link"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-3)' }}
            onClick={() => setMobileOpen(false)}
          >
            <Shield size={18} strokeWidth={1.5} />
            <span>Admin Login</span>
          </Link>
        </div>
      )}
    </>
  );
}
