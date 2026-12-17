-- ============================================================================
-- V2 BOUTIQUE — PHASE 6: Customer Profiles, Addresses, Cart & RLS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CUSTOMER PROFILES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  mobile_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

create policy "Customers can view own profile"
  on public.customer_profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Customers can insert own profile"
  on public.customer_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Customers can update own profile"
  on public.customer_profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop trigger if exists trg_customer_profiles_updated_at on public.customer_profiles;
create trigger trg_customer_profiles_updated_at
  before update on public.customer_profiles
  for each row
  execute function public.set_updated_at();

-- Automatically create a profile row when a new user registers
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
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_customer_user();

-- ----------------------------------------------------------------------------
-- 2. CUSTOMER ADDRESSES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.customer_addresses (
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

create index if not exists idx_customer_addresses_user
  on public.customer_addresses (user_id, is_default desc, created_at desc);

alter table public.customer_addresses enable row level security;

create policy "Customers can view own addresses"
  on public.customer_addresses
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Customers can insert own addresses"
  on public.customer_addresses
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Customers can update own addresses"
  on public.customer_addresses
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Customers can delete own addresses"
  on public.customer_addresses
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop trigger if exists trg_customer_addresses_updated_at on public.customer_addresses;
create trigger trg_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row
  execute function public.set_updated_at();

-- Ensure only one default address per customer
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

drop trigger if exists trg_single_default_address on public.customer_addresses;
create trigger trg_single_default_address
  before insert or update on public.customer_addresses
  for each row
  execute function public.ensure_single_default_address();

-- ----------------------------------------------------------------------------
-- 3. CUSTOMER CART ITEMS TABLE (Variant storage; prices never trusted from client)
-- ----------------------------------------------------------------------------
create table if not exists public.customer_cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  slug text not null,
  name text not null,
  size text not null,
  colour text not null,
  quantity integer not null check (quantity > 0 and quantity <= 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, size, colour)
);

create index if not exists idx_customer_cart_user
  on public.customer_cart_items (user_id);

alter table public.customer_cart_items enable row level security;

create policy "Customers can view own cart items"
  on public.customer_cart_items
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Customers can insert own cart items"
  on public.customer_cart_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Customers can update own cart items"
  on public.customer_cart_items
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Customers can delete own cart items"
  on public.customer_cart_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop trigger if exists trg_customer_cart_updated_at on public.customer_cart_items;
create trigger trg_customer_cart_updated_at
  before update on public.customer_cart_items
  for each row
  execute function public.set_updated_at();
