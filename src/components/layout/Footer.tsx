import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { Container } from '@/components/ui';
import {
  DEFAULT_STORE_SETTINGS,
  fetchStoreSettings,
  getCachedStoreSettings,
  onStoreSettingsChange,
  type StoreSettings,
} from '@/services/storeSettingsService';
import './Footer.css';

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    getCachedStoreSettings
  );

  useEffect(() => {
    let active = true;
    fetchStoreSettings(true).then((settings) => {
      if (active) setStoreSettings(settings);
    });
    const unsubscribe = onStoreSettingsChange((next) => {
      if (active) setStoreSettings(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const displayName =
    storeSettings.boutiqueName?.trim() || DEFAULT_STORE_SETTINGS.boutiqueName;
  const displayDesc =
    storeSettings.storeDescription?.trim() ||
    DEFAULT_STORE_SETTINGS.storeDescription;
  const contactEmail = storeSettings.contactEmail?.trim() || '';
  const contactPhone = storeSettings.contactPhone?.trim() || '';
  const telHref = contactPhone ? `tel:${contactPhone.replace(/[^\d+]/g, '')}` : '';

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="v2-footer">
      <Container>
        <div className="v2-footer__grid">
          <div className="v2-footer__brand">
            <span className="v2-footer__wordmark">{displayName}</span>
            <p className="v2-footer__desc">{displayDesc}</p>
            <form
              className="v2-footer__newsletter"
              onSubmit={handleSubscribe}
              aria-label="New arrivals email signup"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSubscribed(false);
                }}
                placeholder="Enter your email for updates"
                aria-label="Email address"
                required
              />
              <button type="submit">Join</button>
            </form>
            {subscribed && (
              <p className="type-caption" style={{ color: 'var(--color-success)' }}>
                Thank you. You are subscribed to seasonal updates.
              </p>
            )}
          </div>

          <div>
            <h2 className="v2-footer__heading">Shop</h2>
            <ul className="v2-footer__list">
              <li>
                <Link to="/" className="v2-footer__link">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/collections" className="v2-footer__link">
                  All Collections
                </Link>
              </li>
              <li>
                <Link to="/collections?category=Outerwear" className="v2-footer__link">
                  Outerwear
                </Link>
              </li>
              <li>
                <Link to="/collections?category=Dresses" className="v2-footer__link">
                  Dresses
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="v2-footer__link">
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="v2-footer__heading">Client Care</h2>
            <ul className="v2-footer__list">
              {contactEmail ? (
                <li>
                  <a href={`mailto:${contactEmail}`} className="v2-footer__link">
                    {contactEmail}
                  </a>
                </li>
              ) : (
                <li>
                  <span className="v2-footer__link">Email support available on request</span>
                </li>
              )}
              {contactPhone ? (
                <li>
                  <a href={telHref} className="v2-footer__link">
                    {contactPhone}
                  </a>
                </li>
              ) : null}
              <li>
                <Link to="/#story" className="v2-footer__link">
                  About V2 BOUTIQUE
                </Link>
              </li>
              <li>
                <a href="/#app-download" className="v2-footer__link">
                  Get Android App
                </a>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  className="v2-footer__link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}
                >
                  <Shield size={14} strokeWidth={1.5} />
                  <span>Admin Login</span>
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="v2-footer__heading">Policies &amp; Help</h2>
            <ul className="v2-footer__list">
              <li>
                <span className="v2-footer__link">Shipping &amp; Delivery</span>
              </li>
              <li>
                <span className="v2-footer__link">Returns &amp; Exchanges</span>
              </li>
              <li>
                <span className="v2-footer__link">Privacy Policy</span>
              </li>
              <li>
                <span className="v2-footer__link">Terms of Use</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="v2-footer__bottom">
          <span>© {new Date().getFullYear()} V2 BOUTIQUE. All rights reserved.</span>
          <span>Modern Neutral Editorial · Made to last</span>
        </div>
      </Container>
    </footer>
  );
}
