-- ============================================================================
-- [1] Skema Tabel Awal KantinKita (PostgreSQL / Supabase)
-- Jalankan PERTAMA kali di: Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

-- 1. Pengaturan aplikasi (1 baris saja dengan id = 'singleton')
create table if not exists public.app_settings (
  id text primary key default 'singleton',
  pin_hash text not null,
  store_name text not null,
  last_backup_at timestamptz,
  school_calendar jsonb not null default '[]'::jsonb,
  setup_done boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Data seller / supplier (hanya data referensi, seller tidak login)
create table if not exists public.sellers (
  id text primary key,
  name text not null,
  phone text not null default '',
  note text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Daftar produk snack kantin
create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  buy_price numeric not null check (buy_price >= 0),
  sell_price numeric not null check (sell_price >= 0),
  initial_stock integer not null default 0 check (initial_stock >= 0),
  seller_id text references public.sellers(id) on delete set null,
  estimated_daily_sales numeric,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  deactivated_at timestamptz
);

create index if not exists idx_products_is_active on public.products (is_active);
create index if not exists idx_products_category on public.products (category);

-- 4. Catatan harian (1 baris per tanggal YYYY-MM-DD)
create table if not exists public.daily_logs (
  date text primary key,
  is_school_day boolean not null default true,
  incoming jsonb not null default '[]'::jsonb,
  end_of_day_stock jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.app_settings enable row level security;
alter table public.sellers enable row level security;
alter table public.products enable row level security;
alter table public.daily_logs enable row level security;

drop policy if exists "Allow single-user access app_settings" on public.app_settings;
create policy "Allow single-user access app_settings"
  on public.app_settings for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow single-user access sellers" on public.sellers;
create policy "Allow single-user access sellers"
  on public.sellers for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow single-user access products" on public.products;
create policy "Allow single-user access products"
  on public.products for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow single-user access daily_logs" on public.daily_logs;
create policy "Allow single-user access daily_logs"
  on public.daily_logs for all
  to anon, authenticated
  using (true)
  with check (true);
