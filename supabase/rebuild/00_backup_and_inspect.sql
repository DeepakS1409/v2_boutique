-- ============================================================================
-- V2 BOUTIQUE — 00: BACKUP & READ-ONLY SCHEMA INSPECTION
-- Safe to execute anytime. Makes ZERO modifications to existing data/schema.
-- Run this in Supabase SQL Editor and export/save the JSON results before reset.
-- ============================================================================

-- 1. Inventory of all existing public tables and row counts
select
  table_name,
  (xpath('/row/cnt/text()', query_to_xml(format('select count(*) as cnt from public.%I', table_name), false, true, '')))[1]::text::int as row_count
from information_schema.tables
where table_schema = 'public'
  and table_type = 'BASE TABLE'
order by table_name;

-- 2. Existing views, functions, triggers, and RLS policies
select routine_name, routine_type
from information_schema.routines
where routine_schema = 'public'
order by routine_name;

select event_object_table as table_name, trigger_name, action_timing, event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;

-- 3. JSON Data Backup Snapshot (save the output of each query if data exists)
select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_admin_users
from (select * from public.admin_users) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_categories
from (select * from public.categories) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_products
from (select * from public.products) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_product_images
from (select * from public.product_images) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_product_variants
from (select * from public.product_variants) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_customer_profiles
from (select * from public.customer_profiles) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_customer_addresses
from (select * from public.customer_addresses) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_orders
from (select * from public.orders) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_order_items
from (select * from public.order_items) t;

select coalesce(jsonb_agg(t), '[]'::jsonb) as backup_payments
from (select * from public.payments) t;
