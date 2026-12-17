import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface RegisterInput {
  fullName: string;
  email: string;
  mobileNumber?: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

function mapAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Please try again.';
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'An account with this email already exists. Please log in.';
  }
  if (msg.includes('password should be at least')) {
    return 'Please choose a password with at least 6 characters.';
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return 'Please enter a valid email address.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please check your email and click the confirmation link before logging in.';
  }
  if (msg.includes('rate limit')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Something went wrong. Please try again.';
}

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Customer sign-in is not connected yet. Please add your Supabase details in .env.local.'
    );
  }
  return supabase;
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function registerCustomer(input: RegisterInput): Promise<{
  user: User | null;
  needsEmailConfirmation: boolean;
}> {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        mobile_number: input.mobileNumber?.trim() || null,
      },
    },
  });

  if (error) {
    throw new Error(mapAuthError(error.message));
  }

  // Supabase returns empty identities when email is already registered (with confirmation enabled)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Please log in.');
  }

  return {
    user: data.user,
    needsEmailConfirmation: !data.session,
  };
}

export async function loginCustomer(input: LoginInput): Promise<Session | null> {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: input.email.trim(),
    password: input.password,
  });

  if (error) {
    throw new Error(mapAuthError(error.message));
  }

  return data.session;
}

export async function logoutCustomer(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error('Could not log out right now. Please try again.');
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const client = requireSupabase();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    throw new Error(mapAuthError(error.message));
  }
}

export async function updateCustomerPassword(newPassword: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(mapAuthError(error.message));
  }
}
