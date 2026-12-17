-- ============================================================================
-- V2 BOUTIQUE — PHASE 7: Orders, Order Items, Payments & Atomic Inventory
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORDERS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references auth.users(id) on delete restrict,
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

create index if not exists idx_orders_customer on public.orders (customer_id, created_at desc);
create index if not exists idx_orders_status on public.orders (order_status, payment_status);

alter table public.orders enable row level security;

create policy "Customers can view own orders"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = customer_id or public.is_admin());

-- Customers cannot directly insert/update/delete orders; only Edge Functions (service_role)
-- or SECURITY DEFINER RPCs / Admins can mutate orders.
create policy "Admins can manage orders"
  on public.orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. ORDER ITEMS TABLE (Preserves historical snapshots even if product changes)
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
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

create index if not exists idx_order_items_order on public.order_items (order_id);

alter table public.order_items enable row level security;

create policy "Customers can view own order items"
  on public.order_items
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.customer_id = auth.uid()
    )
  );

create policy "Admins can manage order items"
  on public.order_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. PAYMENTS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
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

create index if not exists idx_payments_order on public.payments (order_id);

alter table public.payments enable row level security;

create policy "Customers can view own payments"
  on public.payments
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id
        and o.customer_id = auth.uid()
    )
  );

create policy "Admins can manage payments"
  on public.payments
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. ATOMIC ORDER CREATION & STOCK RESERVATION RPC (Server-Side Pricing)
-- ----------------------------------------------------------------------------
create or replace function public.reserve_and_create_order(
  p_customer_id uuid,
  p_address jsonb,
  p_items jsonb,
  p_payment_method text,
  p_idempotency_key text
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
  v_total numeric(10, 2) := 0;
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

  -- Idempotency check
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

  -- Lock products & variants, validate stock, compute server-side prices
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

    -- Lock variant if present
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

  -- Delivery rule: Free delivery on orders >= 1500, otherwise 25
  v_delivery := case when v_subtotal >= 1500 then 0 else 25 end;
  v_total := v_subtotal + v_delivery;

  update public.orders
  set subtotal = v_subtotal,
      delivery_charge = v_delivery,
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
    'delivery_charge', v_delivery,
    'total_amount', v_total,
    'duplicate', false
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. RELEASE RESERVED STOCK ON FAILED / CANCELLED ORDER
-- ----------------------------------------------------------------------------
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

-- Customer-safe cancellation RPC (only pending or confirmed orders)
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
