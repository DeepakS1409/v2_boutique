import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type PaymentMethod = 'razorpay' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cod_pending';
export type OrderStatus =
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
  createdAt: string;
  items: OrderItemRecord[];
}

export interface CreateCheckoutOrderInput {
  address: DeliveryAddressSnapshot;
  items: {
    product_id: string;
    size: string;
    colour: string;
    quantity: number;
  }[];
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}

export interface CreateCheckoutOrderResponse {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  amountInPaise?: number;
  currency?: string;
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Checkout is not connected yet. Please connect your Supabase project in .env.local.'
    );
  }
  return supabase;
}

export async function createCheckoutOrder(
  input: CreateCheckoutOrderInput
): Promise<CreateCheckoutOrderResponse> {
  const client = requireClient();
  const { data, error } = await client.functions.invoke('create-checkout-order', {
    body: input,
  });

  if (error) {
    throw new Error(error.message || 'Could not start your order. Please try again.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }

  return data as CreateCheckoutOrderResponse;
}

export async function verifyRazorpayPayment(payload: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ verified: boolean; orderNumber?: string }> {
  const client = requireClient();
  const { data, error } = await client.functions.invoke('verify-razorpay-payment', {
    body: payload,
  });

  if (error || !data?.verified) {
    throw new Error(
      data?.error || 'Payment could not be verified. If money was deducted, it will be refunded.'
    );
  }

  return data as { verified: boolean; orderNumber?: string };
}

interface DbOrderItemRow {
  id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_image_snapshot: string;
  selected_size: string;
  selected_colour: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface DbOrderRow {
  id: string;
  order_number: string;
  delivery_address_snapshot: DeliveryAddressSnapshot;
  subtotal: number;
  delivery_charge: number;
  discount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  created_at: string;
  order_items: DbOrderItemRow[] | null;
}

function mapOrder(row: DbOrderRow): CustomerOrder {
  return {
    id: row.id,
    orderNumber: row.order_number,
    deliveryAddress: row.delivery_address_snapshot,
    subtotal: Number(row.subtotal),
    deliveryCharge: Number(row.delivery_charge),
    discount: Number(row.discount),
    totalAmount: Number(row.total_amount),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    createdAt: row.created_at,
    items: (row.order_items ?? []).map((item) => ({
      id: item.id,
      productId: item.product_id,
      productNameSnapshot: item.product_name_snapshot,
      productImageSnapshot: item.product_image_snapshot,
      selectedSize: item.selected_size,
      selectedColour: item.selected_colour,
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      lineTotal: Number(item.line_total),
    })),
  };
}

const ORDER_SELECT = `
  id,
  order_number,
  delivery_address_snapshot,
  subtotal,
  delivery_charge,
  discount,
  total_amount,
  payment_method,
  payment_status,
  order_status,
  created_at,
  order_items (
    id,
    product_id,
    product_name_snapshot,
    product_image_snapshot,
    selected_size,
    selected_colour,
    quantity,
    unit_price,
    line_total
  )
`;

export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Could not load your orders right now. Please try again.');
  }

  return (data as unknown as DbOrderRow[]).map(mapOrder);
}

export async function fetchOrderByNumber(orderNumber: string): Promise<CustomerOrder | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error) {
    throw new Error('Could not load this order. Please try again.');
  }

  if (!data) return null;
  return mapOrder(data as unknown as DbOrderRow);
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('cancel_customer_order', {
    p_order_id: orderId,
  });

  if (error) {
    throw new Error(error.message || 'Could not cancel this order.');
  }
}
