import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface CustomerProfile {
  id: string;
  fullName: string;
  mobileNumber: string;
}

export interface CustomerAddress {
  id: string;
  fullName: string;
  mobileNumber: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark: string;
  isDefault: boolean;
}

export type CustomerAddressInput = Omit<CustomerAddress, 'id'>;

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Account service is not connected yet.');
  }
  return supabase;
}

export async function fetchCustomerProfile(userId: string): Promise<CustomerProfile> {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_profiles')
    .select('id, full_name, mobile_number')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error('Could not load your profile. Please try again.');
  }

  return {
    id: userId,
    fullName: data?.full_name ?? '',
    mobileNumber: data?.mobile_number ?? '',
  };
}

export async function saveCustomerProfile(
  userId: string,
  profile: { fullName: string; mobileNumber: string }
): Promise<CustomerProfile> {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_profiles')
    .upsert(
      {
        id: userId,
        full_name: profile.fullName.trim(),
        mobile_number: profile.mobileNumber.trim() || null,
      },
      { onConflict: 'id' }
    )
    .select('id, full_name, mobile_number')
    .single();

  if (error) {
    throw new Error('Could not save your profile. Please try again.');
  }

  return {
    id: data.id,
    fullName: data.full_name ?? '',
    mobileNumber: data.mobile_number ?? '',
  };
}

interface DbAddressRow {
  id: string;
  full_name: string;
  mobile_number: string;
  house_flat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pin_code: string;
  landmark: string | null;
  is_default: boolean;
}

function mapAddress(row: DbAddressRow): CustomerAddress {
  return {
    id: row.id,
    fullName: row.full_name,
    mobileNumber: row.mobile_number,
    houseFlat: row.house_flat,
    street: row.street,
    area: row.area,
    city: row.city,
    state: row.state,
    pinCode: row.pin_code,
    landmark: row.landmark ?? '',
    isDefault: row.is_default,
  };
}

export async function fetchCustomerAddresses(): Promise<CustomerAddress[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_addresses')
    .select(
      'id, full_name, mobile_number, house_flat, street, area, city, state, pin_code, landmark, is_default'
    )
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Could not load your saved addresses. Please try again.');
  }

  return (data as DbAddressRow[]).map(mapAddress);
}

export async function createCustomerAddress(
  userId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_addresses')
    .insert({
      user_id: userId,
      full_name: input.fullName.trim(),
      mobile_number: input.mobileNumber.trim(),
      house_flat: input.houseFlat.trim(),
      street: input.street.trim(),
      area: input.area.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pin_code: input.pinCode.trim(),
      landmark: input.landmark.trim() || null,
      is_default: input.isDefault,
    })
    .select(
      'id, full_name, mobile_number, house_flat, street, area, city, state, pin_code, landmark, is_default'
    )
    .single();

  if (error) {
    throw new Error('Could not save this address. Please check your details and try again.');
  }

  return mapAddress(data as DbAddressRow);
}

export async function updateCustomerAddress(
  addressId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_addresses')
    .update({
      full_name: input.fullName.trim(),
      mobile_number: input.mobileNumber.trim(),
      house_flat: input.houseFlat.trim(),
      street: input.street.trim(),
      area: input.area.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pin_code: input.pinCode.trim(),
      landmark: input.landmark.trim() || null,
      is_default: input.isDefault,
    })
    .eq('id', addressId)
    .select(
      'id, full_name, mobile_number, house_flat, street, area, city, state, pin_code, landmark, is_default'
    )
    .single();

  if (error) {
    throw new Error('Could not update this address. Please try again.');
  }

  return mapAddress(data as DbAddressRow);
}

export async function deleteCustomerAddress(addressId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('customer_addresses')
    .delete()
    .eq('id', addressId);

  if (error) {
    throw new Error('Could not remove this address. Please try again.');
  }
}

export async function setDefaultCustomerAddress(addressId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('customer_addresses')
    .update({ is_default: true })
    .eq('id', addressId);

  if (error) {
    throw new Error('Could not set default address. Please try again.');
  }
}
