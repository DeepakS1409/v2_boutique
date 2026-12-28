import { apiRequest } from '@/lib/apiClient';

export type PaymentMethod = 'whatsapp' | 'cod' | 'razorpay';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cod_pending';
export type OrderStatus =
  | 'new'
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface DeliveryAddressSnapshot {
  fullName: string;
  mobileNumber: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
}

export interface OrderItemRecord {
  id: string;
  productId: string | null;
  productNameSnapshot: string;
  productImageSnapshot: string;
  selectedSize: string;
  selectedColour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  deliveryAddress: DeliveryAddressSnapshot;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  estimatedDeliveryDate?: string | null;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface CreateCheckoutOrderInput {
  address: DeliveryAddressSnapshot;
  items: {
    product_id: string;
    slug?: string;
    size: string;
    colour: string;
    quantity: number;
  }[];
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
  isBuyNow?: boolean;
}

export interface CreateCheckoutOrderResponse {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  orderStatus?: OrderStatus;
  order?: CustomerOrder;
}

export async function createCheckoutOrder(
  input: CreateCheckoutOrderInput
): Promise<CreateCheckoutOrderResponse> {
  return apiRequest<CreateCheckoutOrderResponse>('/orders', {
    method: 'POST',
    auth: true,
    body: input,
  });
}

export async function verifyRazorpayPayment(payload: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ verified: boolean; orderNumber: string }> {
  return apiRequest<{ verified: boolean; orderNumber: string }>(
    '/orders/verify-payment',
    {
      method: 'POST',
      auth: true,
      body: payload,
    }
  );
}

export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  return apiRequest<CustomerOrder[]>('/orders', {
    method: 'GET',
    auth: true,
  });
}

export async function fetchOrderByNumber(
  orderNumber: string
): Promise<CustomerOrder | null> {
  return apiRequest<CustomerOrder | null>(
    `/orders/${encodeURIComponent(orderNumber)}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  await apiRequest(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    auth: true,
  });
}
