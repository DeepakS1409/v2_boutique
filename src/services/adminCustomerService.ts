import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

export interface AdminCustomerSummary {
  id: string;
  name: string;
  mobileNumber: string;
  email: string;
  registeredAt: string | null;
  isActive: boolean;
  status: 'active' | 'deactivated';
  orderCount: number;
  totalSpent: number;
}

export interface AdminCustomerOrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string | null;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
}

export interface AdminCustomerListResponse {
  customers: AdminCustomerSummary[];
  meta: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    total_registered: number;
    active_count: number;
    deactivated_count: number;
  };
}

export interface AdminCustomerDetailResponse {
  customer: AdminCustomerSummary;
  orders: AdminCustomerOrderSummary[];
}

export async function fetchAdminCustomers(params?: {
  q?: string;
  status?: 'active' | 'deactivated' | 'all';
  page?: number;
  perPage?: number;
}): Promise<AdminCustomerListResponse> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin session is not connected.');
  }

  const query = new URLSearchParams();
  if (params?.q?.trim()) query.set('q', params.q.trim());
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.perPage) query.set('per_page', String(params.perPage));

  const qs = query.toString();
  return apiRequest<AdminCustomerListResponse>(
    `/admin/customers${qs ? `?${qs}` : ''}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export async function fetchAdminCustomerDetail(
  id: string
): Promise<AdminCustomerDetailResponse> {
  return apiRequest<AdminCustomerDetailResponse>(`/admin/customers/${id}`, {
    method: 'GET',
    auth: true,
  });
}

export async function deactivateAdminCustomer(
  id: string
): Promise<AdminCustomerSummary> {
  return apiRequest<AdminCustomerSummary>(`/admin/customers/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}
