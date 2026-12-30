import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CartDrawer } from '@/components/cart';
import { sendVisitorHeartbeat, trackVisitorPageView } from '@/services/visitorTrackingService';
import { Header } from './Header';
import { Footer } from './Footer';

export function MainLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  useEffect(() => {
    if (!pathname.startsWith('/product/')) {
      trackVisitorPageView({ path: pathname });
    }
    const timer = window.setInterval(() => {
      sendVisitorHeartbeat(pathname);
    }, 45000);
    return () => window.clearInterval(timer);
  }, [pathname]);

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
