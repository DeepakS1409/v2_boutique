-- ============================================================================
-- V2 BOUTIQUE — 05: ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
alter table public.user_roles enable row level security;
alter table public.admin_users enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.categories enable row level security;
alter table public.sizes enable row level security;
alter table public.colours enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.product_reviews enable row level security;
alter table public.website_settings enable row level security;

-- Prevent privilege escalation via client APIs
revoke insert, update, delete on public.admin_users from anon, authenticated;
revoke insert, update, delete on public.user_roles from anon, authenticated;

-- 1. Roles & Admin Users
create policy "Users can view own roles or admins view all"
  on public.user_roles for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins can view admin list"
  on public.admin_users for select to authenticated
  using (public.is_admin());

-- 2. Customer Profiles
create policy "Customers view own profile or admin"
  on public.customer_profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "Customers insert own profile"
  on public.customer_profiles for insert to authenticated
  with check (auth.uid() = id);

create policy "Customers update own profile"
  on public.customer_profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 3. Customer Addresses
create policy "Customers manage own addresses"
  on public.customer_addresses for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Categories, Sizes & Colours
create policy "Public read active categories"
  on public.categories for select to anon, authenticated
  using ((status = 'active' and is_active = true) or public.is_admin());

create policy "Admins manage categories"
  on public.categories for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read sizes"
  on public.sizes for select to anon, authenticated
  using (true);

create policy "Admins manage sizes"
  on public.sizes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read colours"
  on public.colours for select to anon, authenticated
  using (true);

create policy "Admins manage colours"
  on public.colours for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Products, Images & Variants
create policy "Public read active products"
  on public.products for select to anon, authenticated
  using (status = 'active' or public.is_admin());

create policy "Admins manage products"
  on public.products for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read active product images"
  on public.product_images for select to anon, authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_images.product_id and p.status = 'active')
  );

create policy "Admins manage product images"
  on public.product_images for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read active product variants"
  on public.product_variants for select to anon, authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_variants.product_id and p.status = 'active')
  );

create policy "Admins manage product variants"
  on public.product_variants for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Shopping Cart & Wishlist
create policy "Customers manage own cart"
  on public.carts for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Customers manage own cart items"
  on public.cart_items for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Customers manage own wishlist"
  on public.wishlists for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Coupons
create policy "Authenticated read active coupons"
  on public.coupons for select to authenticated
  using (is_active = true or public.is_admin());

create policy "Admins manage coupons"
  on public.coupons for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 8. Orders, Order Items & Payments (Customers read-only; mutations via RPC/Edge/Admin)
create policy "Customers read own orders"
  on public.orders for select to authenticated
  using (auth.uid() = customer_id or public.is_admin());

create policy "Admins manage orders"
  on public.orders for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Customers read own order items"
  on public.order_items for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_items.order_id and o.customer_id = auth.uid())
  );

create policy "Admins manage order items"
  on public.order_items for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Customers read own payments"
  on public.payments for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = payments.order_id and o.customer_id = auth.uid())
  );

create policy "Admins manage payments"
  on public.payments for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 9. Product Reviews
create policy "Public read approved reviews"
  on public.product_reviews for select to anon, authenticated
  using (is_approved = true or auth.uid() = user_id or public.is_admin());

create policy "Customers write own reviews"
  on public.product_reviews for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Customers update or delete own reviews"
  on public.product_reviews for update to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

create policy "Customers or admins delete reviews"
  on public.product_reviews for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- 10. Website Settings
create policy "Public read website settings"
  on public.website_settings for select to anon, authenticated
  using (true);

create policy "Admins manage website settings"
  on public.website_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
