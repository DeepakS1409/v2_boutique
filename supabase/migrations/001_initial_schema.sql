-- ============================================================================
-- V2 BOUTIQUE — PHASE 5: PostgreSQL Schema, Two-Image Validation, RLS & Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ADMIN AUTHORIZATION TABLE & HELPER
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

create policy "Admins can view admin list"
  on public.admin_users
  for select
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_status on public.categories (status);

alter table public.categories enable row level security;

create policy "Public can read active categories"
  on public.categories
  for select
  to anon, authenticated
  using (status = 'active' or public.is_admin());

create policy "Admins can manage categories"
  on public.categories
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. PRODUCTS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.products (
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

create index if not exists idx_products_status on public.products (status);
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_featured on public.products (is_featured) where status = 'active';
create index if not exists idx_products_created_at on public.products (created_at desc);

alter table public.products enable row level security;

create policy "Public can read active products"
  on public.products
  for select
  to anon, authenticated
  using (status = 'active' or public.is_admin());

create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. PRODUCT IMAGES TABLE (Enforces exactly 2 images per active product)
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  storage_path text not null unique,
  image_position smallint not null check (image_position in (1, 2)),
  created_at timestamptz not null default now(),
  unique (product_id, image_position)
);

create index if not exists idx_product_images_product on public.product_images (product_id, image_position);

alter table public.product_images enable row level security;

create policy "Public can read images of active products"
  on public.product_images
  for select
  to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and p.status = 'active'
    )
  );

create policy "Admins can manage product images"
  on public.product_images
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Enforce two-image requirement before publishing a product as active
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

drop trigger if exists trg_products_require_two_images on public.products;
create trigger trg_products_require_two_images
  before insert or update on public.products
  for each row
  execute function public.enforce_two_images_before_publish();

-- Prevent deleting an image if parent product is currently active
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

drop trigger if exists trg_prevent_active_image_delete on public.product_images;
create trigger trg_prevent_active_image_delete
  before delete on public.product_images
  for each row
  execute function public.prevent_active_product_image_delete();

-- ----------------------------------------------------------------------------
-- 5. PRODUCT VARIANTS TABLE (Sizes, Colours, Variant Stock)
-- ----------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  colour_name text not null,
  colour_hex text not null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, colour_name)
);

create index if not exists idx_product_variants_product on public.product_variants (product_id);

alter table public.product_variants enable row level security;

create policy "Public can read variants of active products"
  on public.product_variants
  for select
  to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.products p
      where p.id = product_variants.product_id
        and p.status = 'active'
    )
  );

create policy "Admins can manage product variants"
  on public.product_variants
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists trg_variants_updated_at on public.product_variants;
create trigger trg_variants_updated_at
  before update on public.product_variants
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view product images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "Admins can upload product images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admins can update product images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admins can delete product images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
