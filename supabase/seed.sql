-- ============================================================================
-- V2 BOUTIQUE — Initial Seed Data (Categories, Draft Products -> 2 Images -> Active)
-- ============================================================================

insert into public.categories (name, slug, description, status)
values
  ('Outerwear', 'outerwear', 'Coats, trenches, and cold-weather layers.', 'active'),
  ('Dresses', 'dresses', 'Silk and cashmere column dresses.', 'active'),
  ('Tailoring', 'tailoring', 'Structured blazers and tailored separates.', 'active'),
  ('Bottom Wear', 'bottom-wear', 'Pleated and wide-leg trousers.', 'active'),
  ('Tops', 'tops', 'Draped silk blouses and shirting.', 'active'),
  ('Accessories', 'accessories', 'Handwoven cashmere shawls and wraps.', 'active'),
  ('Ethnic Wear', 'ethnic-wear', 'Handwoven silk ensembles.', 'active')
on conflict (slug) do nothing;

-- Insert products as 'draft' first, attach 2 images, then publish as 'active'
with cat as (select id, name from public.categories),
inserted as (
  insert into public.products (
    name, slug, description, category_id, selling_price, original_price,
    stock_quantity, status, is_featured, material, badge, edition_code,
    collection_tag, silhouette_note, tags
  )
  values
    (
      'Solstice Double-Faced Coat',
      'solstice-double-faced-coat',
      'A soft, double-faced cashmere coat tailored for effortless warmth. Features deep side pockets and a clean draped collar.',
      (select id from cat where name = 'Outerwear'),
      2450, null, 8, 'draft', true,
      '100% Virgin Cashmere · Sand', 'Best Seller', 'NO. 01',
      'Capsule 01 · Outerwear',
      'Unlined hand-finished seams with a relaxed dropped shoulder.',
      array['Best Sellers', 'New Arrivals']
    ),
    (
      'Serene Silk Column Dress',
      'serene-silk-column-dress',
      'Cut from smooth mulberry silk that moves gracefully with every step. Easy to wear for evening dinners or special occasions.',
      (select id from cat where name = 'Dresses'),
      1420, 1680, 4, 'draft', true,
      'Mulberry Silk Satin · Ivory', '15% Off', 'NO. 02',
      'Capsule 01 · Evening',
      'Bias-cut fluid drape with concealed French side-seam closure.',
      array['New Arrivals']
    ),
    (
      'Architectural Wool Blazer',
      'architectural-wool-blazer',
      'A structured yet comfortable wool blazer with clean lapels and natural horn buttons. Pairs easily with trousers or dresses.',
      (select id from cat where name = 'Tailoring'),
      1490, null, 10, 'draft', true,
      'Italian Barathea Wool · Espresso', null, 'NO. 03',
      'Capsule 01 · Tailoring',
      'Sculpted lapel geometry with natural horn buttons.',
      array['Best Sellers']
    ),
    (
      'Palazzo Pleated Trouser',
      'palazzo-pleated-trouser',
      'Relaxed wide-leg trousers crafted from breathable silk-wool gabardine. Designed for all-day comfort and a clean drape.',
      (select id from cat where name = 'Bottom Wear'),
      890, null, 12, 'draft', true,
      'Silk-Wool Gabardine · Warm Taupe', null, 'NO. 04',
      'Capsule 01 · Bottom Wear',
      'High-waisted double front pleats with elongated wide leg.',
      array['Best Sellers']
    )
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.product_images (product_id, image_url, storage_path, image_position)
select
  i.id,
  case i.slug
    when 'solstice-double-faced-coat' then 'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=720&q=80'
    when 'serene-silk-column-dress' then 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=720&q=80'
    when 'architectural-wool-blazer' then 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=720&q=80'
    else 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=720&q=80'
  end,
  i.slug || '/photo-1.jpg',
  1
from inserted i
union all
select
  i.id,
  case i.slug
    when 'solstice-double-faced-coat' then 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=720&q=80'
    when 'serene-silk-column-dress' then 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=720&q=80'
    when 'architectural-wool-blazer' then 'https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?auto=format&fit=crop&w=720&q=80'
    else 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=720&q=80'
  end,
  i.slug || '/photo-2.jpg',
  2
from inserted i;

-- Publish products now that both images are attached
update public.products
set status = 'active'
where slug in (
  'solstice-double-faced-coat',
  'serene-silk-column-dress',
  'architectural-wool-blazer',
  'palazzo-pleated-trouser'
);
