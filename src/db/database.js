import { requireSupabase } from './supabaseClient'

function throwIfError(error, action) {
  if (error) {
    throw new Error(`Gagal ${action}: ${error.message}`)
  }
}

function generateId(prefix) {
  const rand = Math.random().toString(36).slice(2, 6)
  return `${prefix}_${Date.now()}_${rand}`
}

function normalizeSettings(row) {
  if (!row) return null
  return {
    id: row.id || 'singleton',
    pin_hash: row.pin_hash,
    store_name: row.store_name,
    last_backup_at: row.last_backup_at || null,
    school_calendar: Array.isArray(row.school_calendar) ? row.school_calendar : [],
    setup_done: Boolean(row.setup_done),
    updated_at: row.updated_at || null,
  }
}

function normalizeProduct(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    buy_price: Number(row.buy_price),
    sell_price: Number(row.sell_price),
    initial_stock: Number(row.initial_stock),
    seller_id: row.seller_id || null,
    estimated_daily_sales:
      row.estimated_daily_sales != null ? Number(row.estimated_daily_sales) : null,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    deactivated_at: row.deactivated_at || null,
  }
}

// ─── app_settings ──────────────────────────────────────────────────────────

export async function getSettings() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('app_settings')
    .select('*')
    .eq('id', 'singleton')
    .maybeSingle()

  throwIfError(error, 'memuat pengaturan')
  return normalizeSettings(data)
}

export async function saveSettings(settings) {
  const sb = requireSupabase()
  const payload = {
    id: 'singleton',
    pin_hash: settings.pin_hash,
    store_name: settings.store_name,
    last_backup_at: settings.last_backup_at || null,
    school_calendar: settings.school_calendar || [],
    setup_done: Boolean(settings.setup_done),
    updated_at: new Date().toISOString(),
  }

  const { data, error } = await sb
    .from('app_settings')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single()

  throwIfError(error, 'menyimpan pengaturan')
  return normalizeSettings(data)
}

// ─── sellers ───────────────────────────────────────────────────────────────

export async function getAllSellers() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('sellers')
    .select('*')
    .order('name', { ascending: true })

  throwIfError(error, 'memuat daftar seller')
  return data || []
}

export async function getActiveSellers() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('sellers')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true })

  throwIfError(error, 'memuat seller aktif')
  return data || []
}

export async function addSeller(input) {
  const sb = requireSupabase()
  const seller = {
    id: generateId('sel'),
    name: input.name,
    phone: input.phone || '',
    note: input.note || '',
    is_active: true,
    created_at: new Date().toISOString(),
  }

  const { data, error } = await sb
    .from('sellers')
    .insert(seller)
    .select()
    .single()

  throwIfError(error, 'menambah seller')
  return data
}

export async function updateSeller(seller) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('sellers')
    .upsert(seller, { onConflict: 'id' })
    .select()
    .single()

  throwIfError(error, 'memperbarui seller')
  return data
}

// ─── products ──────────────────────────────────────────────────────────────

export async function getAllProducts() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('products')
    .select('*')
    .order('created_at', { ascending: true })

  throwIfError(error, 'memuat daftar produk')
  return (data || []).map(normalizeProduct)
}

export async function getActiveProducts() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  throwIfError(error, 'memuat produk aktif')
  return (data || []).map(normalizeProduct)
}

export async function getProductById(id) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  throwIfError(error, 'memuat detail produk')
  return normalizeProduct(data)
}

export async function addProduct(input) {
  const sb = requireSupabase()
  const product = {
    id: generateId('prd'),
    name: input.name,
    category: input.category,
    buy_price: Number(input.buy_price),
    sell_price: Number(input.sell_price),
    initial_stock: Number(input.initial_stock),
    seller_id: input.seller_id || null,
    estimated_daily_sales:
      input.estimated_daily_sales != null && input.estimated_daily_sales !== ''
        ? Number(input.estimated_daily_sales)
        : null,
    is_active: true,
    created_at: new Date().toISOString(),
    deactivated_at: null,
  }

  const { data, error } = await sb
    .from('products')
    .insert(product)
    .select()
    .single()

  throwIfError(error, 'menambah produk')
  return normalizeProduct(data)
}

export async function updateProduct(product) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('products')
    .upsert(product, { onConflict: 'id' })
    .select()
    .single()

  throwIfError(error, 'memperbarui produk')
  return normalizeProduct(data)
}

export async function deactivateProduct(id) {
  const sb = requireSupabase()
  const { error } = await sb
    .from('products')
    .update({
      is_active: false,
      deactivated_at: new Date().toISOString(),
    })
    .eq('id', id)

  throwIfError(error, 'menonaktifkan produk')
}
