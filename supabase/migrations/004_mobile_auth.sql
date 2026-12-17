-- ============================================================================
-- V2 BOUTIQUE — Mobile Number Uniqueness & Availability Check
-- ============================================================================

create unique index if not exists idx_customer_profiles_mobile_unique
  on public.customer_profiles (mobile_number)
  where mobile_number is not null;

-- Safe availability check that does not expose customer rows
create or replace function public.is_mobile_registered(p_mobile text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.customer_profiles
    where mobile_number = p_mobile
  );
$$;

grant execute on function public.is_mobile_registered(text) to anon, authenticated;
