-- ============================================================================
-- V2 BOUTIQUE — PHASE 10: Production Database Foundation Alignment
-- Non-destructive migration aligning categories, RLS, and inventory queries.
-- ============================================================================

-- 1. Align categories table with Phase 10 fields (image_url, is_active, updated_at)
alter table public.categories
  add column if not exists image_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

update public.categories
set is_active = (status = 'active')
where is_active is distinct from (status = 'active');

create index if not exists idx_categories_is_active on public.categories (is_active);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row
  execute function public.set_updated_at();

-- Keep public category read policy aligned with both status and is_active
drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
  on public.categories
  for select
  to anon, authenticated
  using ((status = 'active' and is_active = true) or public.is_admin());

-- 2. Explicitly ensure authenticated users cannot self-assign admin privileges
-- (RLS is enabled on admin_users with SELECT-only for existing admins; no INSERT/UPDATE/DELETE policies)
revoke insert, update, delete on public.admin_users from anon, authenticated;

-- 3. Helpful composite index for paginated active product queries
create index if not exists idx_products_active_created
  on public.products (created_at desc)
  where status = 'active';
