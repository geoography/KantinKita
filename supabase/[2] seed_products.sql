-- ============================================================================
-- [2] Seed Data Produk Awal KantinKita
-- Jalankan KEDUA setelah [1] schema_awal.sql di Supabase SQL Editor
-- ============================================================================

insert into public.products (
  id,
  name,
  category,
  buy_price,
  sell_price,
  initial_stock,
  seller_id,
  estimated_daily_sales,
  is_active
) values
  ('prd_1733330000001_k8m2', 'Roma Better Caramel (27g)',      'Kue/Biskuit',   1864, 3000, 0, null, null, true),
  ('prd_1733330000002_p4n7', 'Chitato Sapi Panggang (15g)',    'Keripik',       2000, 3000, 0, null, null, true),
  ('prd_1733330000003_r9w3', 'Chitato Lite Rumput Laut (14g)', 'Keripik',       1900, 3000, 0, null, null, true),
  ('prd_1733330000004_t2v6', 'Choki-Choki (10g)',              'Permen/Coklat', 1100, 1500, 0, null, null, true),
  ('prd_1733330000005_x5q8', 'Yupi Party Mix',                 'Permen/Coklat', 1417, 2000, 0, null, null, true),
  ('prd_1733330000006_b7y4', 'AQUA (600mL)',                   'Minuman',       2208, 4000, 0, null, null, true),
  ('prd_1733330000007_m3z9', 'AQUA (1500mL)',                  'Minuman',       4833, 7000, 0, null, null, true)
on conflict (id) do update set
  name       = excluded.name,
  category   = excluded.category,
  buy_price  = excluded.buy_price,
  sell_price = excluded.sell_price;
