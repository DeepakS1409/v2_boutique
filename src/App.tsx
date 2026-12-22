import { RouterProvider } from 'react-router-dom';
import { AdminAuthProvider } from '@/context/AdminAuthContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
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
              <RouterProvider router={router} />
            </CartProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </DevTestAuthProvider>
    </DevAdminAuthProvider>
  );
}

export default App;
