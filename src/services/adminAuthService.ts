import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { loginCustomer, logoutCustomer } from '@/services/authService';

export async function verifyAdminRole(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    return false;
  }

  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    return false;
  }

  return Boolean(data);
}

export async function loginAdminWithSupabase(
  email: string,
  password: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Admin login is not connected to Supabase.');
  }

  // Reuse centralized Supabase email/password login
  await loginCustomer({ email, password });

  // Server-verified admin role check via SECURITY DEFINER RPC
  const isAdmin = await verifyAdminRole();
  if (!isAdmin) {
    await logoutCustomer();
    throw new Error('This account does not have admin access.');
  }
}

export async function logoutAdminWithSupabase(): Promise<void> {
  await logoutCustomer();
}
