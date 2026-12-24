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
