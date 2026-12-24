-- ============================================================================
-- V2 BOUTIQUE — 02: CORE TABLES, PRIMARY KEYS, FOREIGN KEYS & CONSTRAINTS
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Roles & Admin Authorization
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'staff', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2. Customer Profiles & Addresses
create table public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  mobile_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  mobile_number text not null,
  house_flat text not null,
  street text not null,
  area text not null,
  city text not null,
  state text not null,
  pin_code text not null,
  landmark text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Categories, Sizes & Colours
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  status text not null default 'active' check (status in ('active', 'archived')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sizes (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  sort_order integer not null default 0
);

create table public.colours (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$')
);

-- 4. Products, Images & Variants
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  selling_price numeric(10, 2) not null check (selling_price >= 0),
  original_price numeric(10, 2) check (original_price is null or original_price >= selling_price),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  is_featured boolean not null default false,
  material text,
  badge text,
  edition_code text,
  collection_tag text,
  silhouette_note text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  storage_path text not null unique,
  image_position smallint not null check (image_position in (1, 2)),
  created_at timestamptz not null default now(),
  unique (product_id, image_position)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  colour_name text not null,
  colour_hex text not null check (colour_hex ~ '^#[0-9A-Fa-f]{6}$'),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, colour_name)
);

-- 5. Shopping Cart & Wishlist
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  selected_size text not null,
  selected_colour text not null,
  quantity integer not null check (quantity > 0 and quantity <= 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id, selected_size, selected_colour)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- 6. Coupons & Discounts
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  min_order_amount numeric(10, 2) not null default 0 check (min_order_amount >= 0),
  max_discount_amount numeric(10, 2) check (max_discount_amount is null or max_discount_amount >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Orders, Order Items & Payments
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references auth.users(id) on delete restrict,
  coupon_id uuid references public.coupons(id) on delete set null,
  coupon_code_snapshot text,
  delivery_address_snapshot jsonb not null,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  delivery_charge numeric(10, 2) not null default 0 check (delivery_charge >= 0),
  discount numeric(10, 2) not null default 0 check (discount >= 0),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('razorpay', 'cod')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'cod_pending')),
  order_status text not null default 'pending'
    check (order_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null,
  product_image_snapshot text not null,
  selected_size text not null,
  selected_colour text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  line_total numeric(10, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_provider text not null check (payment_provider in ('razorpay', 'cod')),
  provider_order_id text unique,
  provider_payment_id text unique,
  amount numeric(10, 2) not null check (amount >= 0),
  status text not null default 'created'
    check (status in ('created', 'authorized', 'captured', 'failed', 'cod_pending')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. Product Reviews
create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text,
  comment text,
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

-- 9. Website Settings
create table public.website_settings (
  id integer primary key default 1 check (id = 1),
  boutique_name text not null default 'V2 BOUTIQUE',
  announcement_text text not null default 'Complimentary Delivery on Orders Over $1,500 · Autumn / Winter Atelier',
  contact_email text not null default 'care@v2boutique.com',
  contact_phone text not null default '+39 02 0000 0000',
  free_delivery_threshold numeric(10, 2) not null default 1500 check (free_delivery_threshold >= 0),
  standard_delivery_charge numeric(10, 2) not null default 25 check (standard_delivery_charge >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  show_discounts boolean not null default true,
  updated_at timestamptz not null default now()
);
