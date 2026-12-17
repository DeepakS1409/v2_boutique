import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  mobileToAuthIdentifier,
  validateIndianMobile,
} from '@/utils/mobileValidation';

export interface MobileRegisterInput {
  fullName: string;
  mobileNumber: string;
  password: string;
}

export interface MobileLoginInput {
  mobileNumber: string;
  password: string;
}

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Mobile login is not connected yet. Please add your Supabase details in .env.local.'
    );
  }
  return supabase;
}

export async function registerWithMobile(input: MobileRegisterInput): Promise<{
  user: User | null;
  needsLogin: boolean;
}> {
  const mobile = validateIndianMobile(input.mobileNumber);
  if (!mobile.valid) {
    throw new Error(mobile.error);
  }

  const client = requireSupabase();

  // Check duplicate mobile number via safe SECURITY DEFINER RPC
  const { data: alreadyExists } = await client.rpc('is_mobile_registered', {
    p_mobile: mobile.normalized,
  });

  if (alreadyExists) {
    throw new Error('This mobile number is already registered. Please log in.');
  }

  const authEmail = mobileToAuthIdentifier(mobile.digits10);
  const { data, error } = await client.auth.signUp({
    email: authEmail,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        mobile_number: mobile.normalized,
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('already registered') || msg.includes('already exists')) {
      throw new Error('This mobile number is already registered. Please log in.');
    }
    if (msg.includes('password')) {
      throw new Error('Please choose a password with at least 6 characters.');
    }
    throw new Error('Could not create your account. Please try again.');
  }

  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('This mobile number is already registered. Please log in.');
  }

  return {
    user: data.user,
    needsLogin: !data.session,
  };
}

export async function loginWithMobile(input: MobileLoginInput): Promise<Session | null> {
  const mobile = validateIndianMobile(input.mobileNumber);
  if (!mobile.valid) {
    throw new Error(mobile.error);
  }

  const client = requireSupabase();
  const authEmail = mobileToAuthIdentifier(mobile.digits10);

  const { data, error } = await client.auth.signInWithPassword({
    email: authEmail,
    password: input.password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('invalid login credentials')) {
      throw new Error('Mobile number or password is incorrect. Please try again.');
    }
    throw new Error('Could not log in right now. Please try again.');
  }

  return data.session;
}
