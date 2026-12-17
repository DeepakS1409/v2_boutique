export type DbProductStatus = 'draft' | 'active' | 'archived';
export type DbOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';
export type DbPaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cod_pending';

export interface DbCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  status: 'active' | 'archived';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string;
  selling_price: number;
  original_price: number | null;
  stock_quantity: number;
  status: DbProductStatus;
  is_featured: boolean;
  material: string | null;
  badge: string | null;
  edition_code: string | null;
  collection_tag: string | null;
  silhouette_note: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface DbProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path: string;
  image_position: 1 | 2;
  created_at: string;
}

export interface DbProductVariant {
  id: string;
  product_id: string;
  size: string;
  colour_name: string;
  colour_hex: string;
  stock_quantity: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbCustomerProfile {
  id: string;
  full_name: string;
  mobile_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCustomerAddress {
  id: string;
  user_id: string;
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
  created_at: string;
  updated_at: string;
}

export interface DbOrder {
  id: string;
  order_number: string;
  customer_id: string;
  delivery_address_snapshot: Record<string, unknown>;
  subtotal: number;
  delivery_charge: number;
  discount: number;
  total_amount: number;
  payment_method: 'razorpay' | 'cod';
  payment_status: DbPaymentStatus;
  order_status: DbOrderStatus;
  created_at: string;
  updated_at: string;
}

export interface DbOrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_image_snapshot: string;
  selected_size: string;
  selected_colour: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  created_at: string;
}

export interface DbPayment {
  id: string;
  order_id: string;
  payment_provider: 'razorpay' | 'cod';
  provider_order_id: string | null;
  provider_payment_id: string | null;
  amount: number;
  status: string;
  verified_at: string | null;
  created_at: string;
}
