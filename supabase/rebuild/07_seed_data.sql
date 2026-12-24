-- ============================================================================
-- V2 BOUTIQUE — 07: INITIAL SEED DATA (Settings, Lookups, Categories, Catalogue)
-- Does NOT fabricate customer, order, or payment records.
-- ============================================================================

-- 1. Website Settings
insert into public.website_settings (
  id, boutique_name, announcement_text, contact_email, contact_phone,
  free_delivery_threshold, standard_delivery_charge, low_stock_threshold, show_discounts
)
values (
  1,
  'V2 BOUTIQUE',
  'Complimentary Delivery on Orders Over $1,500 · Autumn / Winter Atelier',
  'care@v2boutique.com',
  '+39 02 0000 0000',
  1500,
  25,
  5,
  true
)
on conflict (id) do update set
  boutique_name = excluded.boutique_name,
  announcement_text = excluded.announcement_text;

-- 2. Standard Sizes & Colours
insert into public.sizes (label, sort_order)
values
  ('XS', 1),
  ('S', 2),
  ('M', 3),
  ('L', 4),
  ('XL', 5),
  ('One Size', 6)
on conflict (label) do nothing;

insert into public.colours (name, hex)
values
  ('Sand', '#C8B9A6'),
  ('Ivory', '#FAF8F5'),
  ('Charcoal', '#1C1B1A'),
  ('Taupe', '#9C8B7A'),
  ('Espresso', '#3E332C'),
  ('Oat', '#E3DACD')
on conflict (name) do nothing;

-- 3. Categories
insert into public.categories (name, slug, description, sort_order, status, is_active)
values
  ('Outerwear', 'outerwear', 'Coats, trenches, and cold-weather layers.', 1, 'active', true),
  ('Dresses', 'dresses', 'Silk and cashmere column dresses.', 2, 'active', true),
  ('Tailoring', 'tailoring', 'Structured blazers and tailored separates.', 3, 'active', true),
  ('Bottom Wear', 'bottom-wear', 'Pleated and wide-leg trousers.', 4, 'active', true),
  ('Tops', 'tops', 'Draped silk blouses and shirting.', 5, 'active', true),
  ('Accessories', 'accessories', 'Handwoven cashmere shawls and wraps.', 6, 'active', true),
  ('Ethnic Wear', 'ethnic-wear', 'Handwoven silk ensembles.', 7, 'active', true)
on conflict (slug) do nothing;

-- 4. Initial Catalogue (Inserted as draft -> attach 2 images -> publish active)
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
      'Italian Barathea Wool · Charcoal', null, 'NO. 03',
      'Capsule 01 · Tailoring',
      'Sculpted lapel geometry with natural horn buttons.',
      array['Best Sellers']
    ),
    (
      'Palazzo Pleated Trouser',
      'palazzo-pleated-trouser',
      'Wide-leg pleated trousers in lightweight wool crepe with a high waist and soft drape for all-day comfort.',
      (select id from cat where name = 'Bottom Wear'),
      890, 1050, 6, 'draft', false,
      'Merino Wool Crepe · Taupe', '15% Off', 'NO. 04',
      'Capsule 01 · Tailoring',
      'Double front pleats with a fluid full-length leg.',
      array['New Arrivals']
    )
  on conflict (slug) do nothing
  returning id, slug
),
imgs as (
  insert into public.product_images (product_id, image_url, storage_path, image_position)
  select i.id, v.url, v.path, v.pos
  from inserted i
  join (
    values
      ('solstice-double-faced-coat', 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80', 'seed/solstice-coat-1.jpg', 1),
      ('solstice-double-faced-coat', 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=80', 'seed/solstice-coat-2.jpg', 2),
      ('serene-silk-column-dress', 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', 'seed/serene-dress-1.jpg', 1),
      ('serene-silk-column-dress', 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80', 'seed/serene-dress-2.jpg', 2),
      ('architectural-wool-blazer', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', 'seed/wool-blazer-1.jpg', 1),
      ('architectural-wool-blazer', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80', 'seed/wool-blazer-2.jpg', 2),
      ('palazzo-pleated-trouser', 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80', 'seed/palazzo-trouser-1.jpg', 1),
      ('palazzo-pleated-trouser', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80', 'seed/palazzo-trouser-2.jpg', 2)
  ) as v(slug, url, path, pos) on v.slug = i.slug
  returning product_id
)
update public.products
set status = 'active'
where id in (select distinct product_id from imgs);
