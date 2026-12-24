-- ============================================================================
-- V2 BOUTIQUE — 03: DATABASE INDEXES
-- ============================================================================

create unique index idx_customer_profiles_mobile_unique
  on public.customer_profiles (mobile_number)
  where mobile_number is not null;

create index idx_customer_addresses_user
  on public.customer_addresses (user_id, is_default desc, created_at desc);

create index idx_categories_status
  on public.categories (status, is_active, sort_order);

create index idx_products_status
  on public.products (status);

create index idx_products_category
  on public.products (category_id);

create index idx_products_featured
  on public.products (is_featured)
  where status = 'active';

create index idx_products_active_created
  on public.products (created_at desc)
  where status = 'active';

create index idx_products_tags_gin
  on public.products using gin (tags);

create index idx_product_images_product
  on public.product_images (product_id, image_position);

create index idx_product_variants_product
  on public.product_variants (product_id);

create index idx_cart_items_user
  on public.cart_items (user_id, cart_id);

create index idx_wishlists_user
  on public.wishlists (user_id, created_at desc);

create index idx_coupons_code_active
  on public.coupons (upper(code))
  where is_active = true;

create index idx_orders_customer
  on public.orders (customer_id, created_at desc);

create index idx_orders_status
  on public.orders (order_status, payment_status);

create index idx_order_items_order
  on public.order_items (order_id);

create index idx_payments_order
  on public.payments (order_id);

create index idx_product_reviews_product
  on public.product_reviews (product_id, created_at desc)
  where is_approved = true;
