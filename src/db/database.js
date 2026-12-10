import { requireSupabase } from './supabaseClient'

function throwIfError(error, action) {
  if (error) {
    throw new Error(`Gagal ${action}: ${error.message}`)
  }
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
