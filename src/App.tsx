import { RouterProvider } from 'react-router-dom';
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
          <CartProvider>
            <RouterProvider router={router} />
          </CartProvider>
        </AuthProvider>
      </DevTestAuthProvider>
    </DevAdminAuthProvider>
  );
}

export default App;
