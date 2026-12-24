-- ============================================================================
-- V2 BOUTIQUE — 04: POSTGRESQL FUNCTIONS & TRIGGERS
-- ============================================================================

-- 1. Generic updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Role & Admin Authorization Helpers
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
  or exists (
    select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;
revoke execute on function public.is_admin() from anon;

create or replace function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and role = p_role
  );
$$;

grant execute on function public.has_role(text) to authenticated;
revoke execute on function public.has_role(text) from anon;

-- 3. Safe mobile number availability check
create or replace function public.is_mobile_registered(p_mobile text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.customer_profiles where mobile_number = p_mobile
  );
$$;

grant execute on function public.is_mobile_registered(text) to anon, authenticated;

-- 4. Auto-create customer profile & default 'customer' role on auth signup
create or replace function public.handle_new_customer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.customer_profiles (id, full_name, mobile_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'mobile_number'
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_customer_user();

-- 5. Enforce exactly 2 images per active product
create or replace function public.enforce_two_images_before_publish()
returns trigger
language plpgsql
as $$
declare
  img_count integer;
begin
  if new.status = 'active' then
    select count(*) into img_count
    from public.product_images
    where product_id = new.id;

    if img_count <> 2 then
      raise exception 'Product "%" must have exactly 2 images (position 1 and 2) before becoming active.', new.name;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_products_require_two_images
  before insert or update on public.products
  for each row
  execute function public.enforce_two_images_before_publish();

create or replace function public.prevent_active_product_image_delete()
returns trigger
language plpgsql
as $$
declare
  parent_status text;
begin
  select status into parent_status
  from public.products
  where id = old.product_id;

  if parent_status = 'active' then
    raise exception 'Cannot delete an image from an active product. Replace the image or set product to draft first.';
  end if;
  return old;
end;
$$;

create trigger trg_prevent_active_image_delete
  before delete on public.product_images
  for each row
  execute function public.prevent_active_product_image_delete();

-- 6. Ensure only one default address per customer
create or replace function public.ensure_single_default_address()
returns trigger
language plpgsql
as $$
begin
  if new.is_default = true then
    update public.customer_addresses
    set is_default = false
    where user_id = new.user_id
      and id <> new.id
      and is_default = true;
  end if;
  return new;
end;
$$;

create trigger trg_single_default_address
  before insert or update on public.customer_addresses
  for each row
  execute function public.ensure_single_default_address();

-- 7. Atomic Order Creation & Stock Reservation RPC (Server-Side Pricing & Coupons)
create or replace function public.reserve_and_create_order(
  p_customer_id uuid,
  p_address jsonb,
  p_items jsonb,
  p_payment_method text,
  p_idempotency_key text,
  p_coupon_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_order public.orders%rowtype;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(10, 2) := 0;
  v_delivery numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_settings public.website_settings%rowtype;
  v_coupon public.coupons%rowtype;
  v_coupon_id uuid := null;
  v_coupon_snapshot text := null;
  v_item jsonb;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_img_url text;
  v_qty integer;
  v_line_total numeric(10, 2);
  v_payment_status text;
  v_order_status text;
begin
  if p_payment_method not in ('razorpay', 'cod') then
    raise exception 'Unsupported payment method.';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  if p_idempotency_key is not null then
    select * into v_existing_order
    from public.orders
    where idempotency_key = p_idempotency_key
      and customer_id = p_customer_id;

    if found then
      return jsonb_build_object(
        'order_id', v_existing_order.id,
        'order_number', v_existing_order.order_number,
        'total_amount', v_existing_order.total_amount,
        'duplicate', true
      );
    end if;
  end if;

  select * into v_settings from public.website_settings where id = 1;
  v_order_number := 'V2-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text, 1, 6));
  v_payment_status := case when p_payment_method = 'cod' then 'cod_pending' else 'pending' end;
  v_order_status := case when p_payment_method = 'cod' then 'confirmed' else 'pending' end;

  insert into public.orders (
    order_number, customer_id, delivery_address_snapshot,
    subtotal, delivery_charge, discount, total_amount,
    payment_method, payment_status, order_status, idempotency_key
  )
  values (
    v_order_number, p_customer_id, p_address,
    0, 0, 0, 0,
    p_payment_method, v_payment_status, v_order_status, p_idempotency_key
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty <= 0 or v_qty > 10 then
      raise exception 'Invalid item quantity.';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and status = 'active'
    for update;

    if not found then
      raise exception 'One of the selected outfits is no longer available.';
    end if;

    if v_product.stock_quantity < v_qty then
      raise exception 'Only % left for "%".', v_product.stock_quantity, v_product.name;
    end if;

    select * into v_variant
    from public.product_variants
    where product_id = v_product.id
      and size = (v_item ->> 'size')
      and colour_name = (v_item ->> 'colour')
    for update;

    if found then
      if not v_variant.is_available or v_variant.stock_quantity < v_qty then
        raise exception 'Selected size or colour for "%" is out of stock.', v_product.name;
      end if;

      update public.product_variants
      set stock_quantity = stock_quantity - v_qty
      where id = v_variant.id;
    end if;

    update public.products
    set stock_quantity = stock_quantity - v_qty
    where id = v_product.id;

    select image_url into v_img_url
    from public.product_images
    where product_id = v_product.id
      and image_position = 1
    limit 1;

    v_line_total := v_product.selling_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;

    insert into public.order_items (
      order_id, product_id, product_name_snapshot, product_image_snapshot,
      selected_size, selected_colour, quantity, unit_price, line_total
    )
    values (
      v_order_id, v_product.id, v_product.name, coalesce(v_img_url, ''),
      coalesce(v_item ->> 'size', 'One Size'),
      coalesce(v_item ->> 'colour', 'Signature'),
      v_qty, v_product.selling_price, v_line_total
    );
  end loop;

  -- Optional coupon validation
  if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
    select * into v_coupon
    from public.coupons
    where upper(code) = upper(btrim(p_coupon_code))
      and is_active = true
      and (starts_at is null or starts_at <= now())
      and (expires_at is null or expires_at >= now())
    for update;

    if not found then
      raise exception 'Invalid or expired coupon code.';
    end if;

    if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
      raise exception 'This coupon has reached its usage limit.';
    end if;

    if v_subtotal < v_coupon.min_order_amount then
      raise exception 'Minimum order of % required for this coupon.', v_coupon.min_order_amount;
    end if;

    if v_coupon.discount_type = 'percentage' then
      v_discount := round((v_subtotal * v_coupon.discount_value) / 100.0, 2);
      if v_coupon.max_discount_amount is not null then
        v_discount := least(v_discount, v_coupon.max_discount_amount);
      end if;
    else
      v_discount := least(v_coupon.discount_value, v_subtotal);
    end if;

    v_coupon_id := v_coupon.id;
    v_coupon_snapshot := v_coupon.code;

    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  v_delivery := case
    when v_subtotal >= coalesce(v_settings.free_delivery_threshold, 1500) then 0
    else coalesce(v_settings.standard_delivery_charge, 25)
  end;
  v_total := greatest(0, v_subtotal - v_discount + v_delivery);

  update public.orders
  set coupon_id = v_coupon_id,
      coupon_code_snapshot = v_coupon_snapshot,
      subtotal = v_subtotal,
      delivery_charge = v_delivery,
      discount = v_discount,
      total_amount = v_total
  where id = v_order_id;

  insert into public.payments (
    order_id, payment_provider, amount, status
  )
  values (
    v_order_id,
    p_payment_method,
    v_total,
    case when p_payment_method = 'cod' then 'cod_pending' else 'created' end
  );

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'delivery_charge', v_delivery,
    'total_amount', v_total,
    'duplicate', false
  );
end;
$$;

-- 8. Restore Reserved Stock & Customer Cancellation
create or replace function public.restore_order_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
begin
  for v_item in
    select product_id, selected_size, selected_colour, quantity
    from public.order_items
    where order_id = p_order_id
  loop
    if v_item.product_id is not null then
      update public.products
      set stock_quantity = stock_quantity + v_item.quantity
      where id = v_item.product_id;

      update public.product_variants
      set stock_quantity = stock_quantity + v_item.quantity
      where product_id = v_item.product_id
        and size = v_item.selected_size
        and colour_name = v_item.selected_colour;
    end if;
  end loop;
end;
$$;

create or replace function public.cancel_customer_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and customer_id = auth.uid()
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.order_status not in ('pending', 'confirmed') then
    raise exception 'This order can no longer be cancelled.';
  end if;

  update public.orders
  set order_status = 'cancelled'
  where id = p_order_id;

  perform public.restore_order_stock(p_order_id);
end;
$$;

-- 9. Updated-at Triggers
create trigger trg_customer_profiles_updated_at before update on public.customer_profiles for each row execute function public.set_updated_at();
create trigger trg_customer_addresses_updated_at before update on public.customer_addresses for each row execute function public.set_updated_at();
create trigger trg_categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger trg_products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger trg_variants_updated_at before update on public.product_variants for each row execute function public.set_updated_at();
create trigger trg_carts_updated_at before update on public.carts for each row execute function public.set_updated_at();
create trigger trg_cart_items_updated_at before update on public.cart_items for each row execute function public.set_updated_at();
create trigger trg_coupons_updated_at before update on public.coupons for each row execute function public.set_updated_at();
create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
create trigger trg_product_reviews_updated_at before update on public.product_reviews for each row execute function public.set_updated_at();
create trigger trg_website_settings_updated_at before update on public.website_settings for each row execute function public.set_updated_at();
