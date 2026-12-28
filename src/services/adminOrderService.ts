import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

export type AdminWorkflowStatus =
  | 'new'
  | 'pending'
  | 'confirmed'
  | 'accepted'
  | 'packed'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type NextOrderActionStatus =
  | 'accepted'
  | 'packed'
  | 'dispatched'
  | 'delivered';

export interface AdminOrderLineItem {
  id: string;
  productId: string | null;
  name: string;
  image: string;
  size: string;
  colour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface AdminOrderDto {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerMobile: string | null;
  deliveryCity: string;
  deliveryAddress: Record<string, string | undefined>;
  itemsSummary: string;
  items: AdminOrderLineItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: AdminWorkflowStatus;
  estimatedDeliveryDate?: string | null;
  createdAt: string | null;
}

export async function fetchAdminOrders(): Promise<AdminOrderDto[]> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<AdminOrderDto[]>('/admin/orders', {
    method: 'GET',
    auth: true,
  });
}

export interface DirectOrderCustomerAddress {
  id: string;
  fullName: string;
  mobileNumber: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
  isDefault: boolean;
}

export interface DirectOrderCustomerOption {
  id: string;
  name: string;
  email: string;
  mobileNumber: string | null;
  addresses: DirectOrderCustomerAddress[];
}

export interface DirectOrderProductOption {
  id: string;
  slug: string;
  name: string;
  price: number;
  stockQuantity: number;
  image: string;
  variants: {
    size: string;
    colourName: string;
    stockQuantity: number;
  }[];
}

export interface DirectOrderOptionsResponse {
  customers: DirectOrderCustomerOption[];
  products: DirectOrderProductOption[];
}

export interface CreateDirectOrderPayload {
  customerId: string;
  address: {
    fullName: string;
    mobileNumber: string;
    houseFlat: string;
    street: string;
    area: string;
    city: string;
    state: string;
    pinCode: string;
    landmark?: string;
  };
  items: {
    product_id: string;
    slug?: string;
    size: string;
    colour: string;
    quantity: number;
  }[];
  paymentMethod: 'cod' | 'prepaid';
  idempotencyKey: string;
}

export async function fetchDirectOrderOptions(): Promise<DirectOrderOptionsResponse> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<DirectOrderOptionsResponse>('/admin/orders/direct-options', {
    method: 'GET',
    auth: true,
  });
}

export async function createDirectOrder(
  payload: CreateDirectOrderPayload
): Promise<AdminOrderDto> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<AdminOrderDto>('/admin/orders', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}

export async function updateAdminOrderStatus(
  orderId: string,
  nextStatus: NextOrderActionStatus
): Promise<AdminOrderDto> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<AdminOrderDto>(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    auth: true,
    body: { status: nextStatus },
  });
}

export async function markAdminOrderPaid(orderId: string): Promise<AdminOrderDto> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<AdminOrderDto>(
    `/admin/orders/${encodeURIComponent(orderId)}/payment-status`,
    {
      method: 'PATCH',
      auth: true,
    }
  );
}
