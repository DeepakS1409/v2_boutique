-- ============================================================================
-- V2 BOUTIQUE — PHASE 10+: Verify EXECUTE Permission on public.is_admin()
-- Non-destructive: does not recreate tables, functions, or RLS policies,
-- and does not insert any admin user records.
-- ============================================================================

grant execute on function public.is_admin() to authenticated;
revoke execute on function public.is_admin() from anon;
