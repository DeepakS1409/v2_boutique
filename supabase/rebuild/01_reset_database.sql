-- ============================================================================
-- V2 BOUTIQUE — 01: COMPLETE DATABASE RESET (DESTRUCTIVE)
-- WARNING: DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL AND COMPLETED BACKUP.
-- Removes all legacy public tables, views, functions, triggers, and storage
-- policies for 'product-images' while preserving auth.users & storage buckets.
-- ============================================================================

begin;

-- 1. Drop trigger on auth.users safely
drop trigger if exists on_auth_user_created on auth.users;

-- 2. Drop storage policies for product-images bucket
drop policy if exists "Public can view product images" on storage.objects;
drop policy if exists "Admins can upload product images" on storage.objects;
drop policy if exists "Admins can update product images" on storage.objects;
drop policy if exists "Admins can delete product images" on storage.objects;

-- 3. Drop all legacy & target public tables (cascade removes triggers, indexes, FKs, policies)
drop table if exists public.product_reviews cascade;
drop table if exists public.wishlists cascade;
drop table if exists public.cart_items cascade;
drop table if exists public.carts cascade;
drop table if exists public.customer_cart_items cascade;
drop table if exists public.payments cascade;
drop table if exists public.order_items cascade;
drop table if exists public.orders cascade;
drop table if exists public.coupons cascade;
drop table if exists public.product_variants cascade;
drop table if exists public.product_images cascade;
drop table if exists public.products cascade;
drop table if exists public.sizes cascade;
drop table if exists public.colours cascade;
drop table if exists public.categories cascade;
drop table if exists public.customer_addresses cascade;
drop table if exists public.customer_profiles cascade;
drop table if exists public.user_roles cascade;
drop table if exists public.admin_users cascade;
drop table if exists public.website_settings cascade;

-- 4. Drop legacy functions
drop function if exists public.cancel_customer_order(uuid) cascade;
drop function if exists public.restore_order_stock(uuid) cascade;
drop function if exists public.reserve_and_create_order(uuid, jsonb, jsonb, text, text) cascade;
drop function if exists public.reserve_and_create_order(uuid, jsonb, jsonb, text, text, text) cascade;
drop function if exists public.ensure_single_default_address() cascade;
drop function if exists public.prevent_active_product_image_delete() cascade;
drop function if exists public.enforce_two_images_before_publish() cascade;
drop function if exists public.handle_new_customer_user() cascade;
drop function if exists public.is_mobile_registered(text) cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.has_role(text) cascade;
drop function if exists public.set_updated_at() cascade;

commit;
