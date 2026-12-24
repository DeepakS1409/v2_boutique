import { apiRequest } from '@/lib/apiClient';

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

interface ApiProfilePayload {
  id?: string;
  name?: string;
  full_name?: string;
  fullName?: string;
  mobile_number?: string | null;
  mobileNumber?: string | null;
}

interface ApiAddressPayload {
  id: string;
  full_name?: string;
  fullName?: string;
  mobile_number?: string;
  mobileNumber?: string;
  house_flat?: string;
  houseFlat?: string;
  street?: string;
  area?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  pinCode?: string;
  landmark?: string | null;
  is_default?: boolean;
  isDefault?: boolean;
}

function mapApiAddress(row: ApiAddressPayload): CustomerAddress {
  return {
    id: row.id,
    fullName: row.full_name ?? row.fullName ?? '',
    mobileNumber: row.mobile_number ?? row.mobileNumber ?? '',
    houseFlat: row.house_flat ?? row.houseFlat ?? '',
    street: row.street ?? '',
    area: row.area ?? '',
    city: row.city ?? '',
    state: row.state ?? '',
    pinCode: row.pin_code ?? row.pinCode ?? '',
    landmark: row.landmark ?? '',
    isDefault: Boolean(row.is_default ?? row.isDefault ?? false),
  };
}

function toApiAddressBody(input: CustomerAddressInput) {
  return {
    full_name: input.fullName.trim(),
    mobile_number: input.mobileNumber.trim(),
    house_flat: input.houseFlat.trim(),
    street: input.street.trim(),
    area: input.area.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pin_code: input.pinCode.trim(),
    landmark: input.landmark?.trim() || null,
    is_default: Boolean(input.isDefault),
  };
}

export async function fetchCustomerProfile(userId: string): Promise<CustomerProfile> {
  const data = await apiRequest<ApiProfilePayload>('/account/profile', {
    method: 'GET',
    auth: true,
  });
  return {
    id: data?.id ?? userId,
    fullName: data?.name ?? data?.full_name ?? data?.fullName ?? '',
    mobileNumber: data?.mobile_number ?? data?.mobileNumber ?? '',
  };
}

export async function saveCustomerProfile(
  userId: string,
  profile: { fullName: string; mobileNumber: string }
): Promise<CustomerProfile> {
  const data = await apiRequest<ApiProfilePayload>('/account/profile', {
    method: 'PUT',
    auth: true,
    body: {
      name: profile.fullName.trim(),
      mobile_number: profile.mobileNumber.trim() || null,
    },
  });
  return {
    id: data?.id ?? userId,
    fullName: data?.name ?? data?.full_name ?? data?.fullName ?? '',
    mobileNumber: data?.mobile_number ?? data?.mobileNumber ?? '',
  };
}

export async function fetchCustomerAddresses(): Promise<CustomerAddress[]> {
  const rows = await apiRequest<ApiAddressPayload[]>('/account/addresses', {
    method: 'GET',
    auth: true,
  });
  return (rows ?? []).map(mapApiAddress);
}

export async function createCustomerAddress(
  _userId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  const row = await apiRequest<ApiAddressPayload>('/account/addresses', {
    method: 'POST',
    auth: true,
    body: toApiAddressBody(input),
  });
  return mapApiAddress(row);
}

export async function updateCustomerAddress(
  addressId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  const row = await apiRequest<ApiAddressPayload>(`/account/addresses/${addressId}`, {
    method: 'PUT',
    auth: true,
    body: toApiAddressBody(input),
  });
  return mapApiAddress(row);
}

export async function deleteCustomerAddress(addressId: string): Promise<void> {
  await apiRequest(`/account/addresses/${addressId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function setDefaultCustomerAddress(addressId: string): Promise<void> {
  await apiRequest(`/account/addresses/${addressId}/default`, {
    method: 'PATCH',
    auth: true,
  });
}
