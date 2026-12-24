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

export async function fetchCustomerProfile(userId: string): Promise<CustomerProfile> {
  const data = await apiRequest<CustomerProfile>('/account/profile', {
    method: 'GET',
    auth: true,
  });
  return {
    id: data?.id ?? userId,
    fullName: data?.fullName ?? '',
    mobileNumber: data?.mobileNumber ?? '',
  };
}

export async function saveCustomerProfile(
  userId: string,
  profile: { fullName: string; mobileNumber: string }
): Promise<CustomerProfile> {
  const data = await apiRequest<CustomerProfile>('/account/profile', {
    method: 'PUT',
    auth: true,
    body: {
      fullName: profile.fullName.trim(),
      mobileNumber: profile.mobileNumber.trim() || null,
    },
  });
  return {
    id: data?.id ?? userId,
    fullName: data?.fullName ?? '',
    mobileNumber: data?.mobileNumber ?? '',
  };
}

export async function fetchCustomerAddresses(): Promise<CustomerAddress[]> {
  return apiRequest<CustomerAddress[]>('/account/addresses', {
    method: 'GET',
    auth: true,
  });
}

export async function createCustomerAddress(
  _userId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  return apiRequest<CustomerAddress>('/account/addresses', {
    method: 'POST',
    auth: true,
    body: input,
  });
}

export async function updateCustomerAddress(
  addressId: string,
  input: CustomerAddressInput
): Promise<CustomerAddress> {
  return apiRequest<CustomerAddress>(`/account/addresses/${addressId}`, {
    method: 'PUT',
    auth: true,
    body: input,
  });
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
