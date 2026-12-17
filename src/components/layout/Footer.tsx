import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { Container } from '@/components/ui';
import './Footer.css';

export function Footer() {
  return (
    <footer className="v2-footer">
      <Container>
        <div className="v2-footer__grid">
          <div className="v2-footer__brand">
            <span className="v2-footer__wordmark">V2 BOUTIQUE</span>
            <p className="v2-footer__desc">
              Timeless luxury clothing made with soft natural fabrics and careful tailoring.
            </p>
            <form
              className="v2-footer__newsletter"
              onSubmit={(e) => e.preventDefault()}
              aria-label="New arrivals email signup"
            >
              <input
                type="email"
                placeholder="Enter your email for updates"
                aria-label="Email address"
              />
              <button type="submit">Join</button>
            </form>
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
                  Collections
                </Link>
              </li>
              <li>
                <Link to="/#story" className="v2-footer__link">
                  Our Story
                </Link>
              </li>
              <li>
                <Link to="/design-system" className="v2-footer__link">
                  Design System
                </Link>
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
            <h2 className="v2-footer__heading">Contact &amp; Social</h2>
            <ul className="v2-footer__list">
              <li>
                <span className="v2-footer__link">care@v2boutique.com</span>
              </li>
              <li>
                <span className="v2-footer__link">+39 02 0000 0000</span>
              </li>
              <li>
                <a href="#instagram" onClick={(e) => e.preventDefault()} className="v2-footer__link">
                  Instagram
                </a>
              </li>
              <li>
                <a href="#pinterest" onClick={(e) => e.preventDefault()} className="v2-footer__link">
                  Pinterest
                </a>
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
          <span>Easy to shop · Made to last</span>
        </div>
      </Container>
    </footer>
  );
}
