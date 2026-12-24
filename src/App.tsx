import { RouterProvider } from 'react-router-dom';
import { AdminAuthProvider } from '@/context/AdminAuthContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { DevAdminAuthProvider } from '@/context/DevAdminAuthContext';
import { DevTestAuthProvider } from '@/context/DevTestAuthContext';
import { router } from './router';

export function App() {
  return (
    <DevAdminAuthProvider>
      <DevTestAuthProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <CartProvider>
              <WishlistProvider>
                <RouterProvider router={router} />
              </WishlistProvider>
            </CartProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </DevTestAuthProvider>
    </DevAdminAuthProvider>
  );
}

export default App;
