import { useState, useEffect } from 'react'
import { isSupabaseConfigured } from '../db/supabaseClient'
import { getSettings, saveSettings } from '../db/database'
import { hashPin, verifyPin } from '../utils/crypto'

function SupabaseConfigNotice() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg max-w-lg w-full p-8">
        <div className="text-4xl mb-3 text-center">🔌</div>
        <h1 className="text-2xl font-bold text-gray-800 text-center mb-2">
          Hubungkan Supabase Terlebih Dahulu
        </h1>
        <p className="text-sm text-gray-600 text-center mb-6">
          KantinKita menyimpan seluruh data di <strong>Supabase</strong>, tetapi kunci koneksi belum diisi.
        </p>

        <ol className="space-y-3 text-sm text-gray-700 bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
          <li>
            <strong>1.</strong> Buat project gratis di <strong>supabase.com</strong>.
          </li>
          <li>
            <strong>2.</strong> Buka menu <strong>SQL Editor</strong> di Supabase, lalu jalankan isi file{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-xs">
              supabase/schema.sql
            </code>.
          </li>
          <li>
            <strong>3.</strong> Salin file{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-xs">
              .env.example
            </code>{' '}
            menjadi{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-xs">
              .env
            </code>
            , lalu isi{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-xs">
              VITE_SUPABASE_URL
            </code>{' '}
            dan{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-xs">
              VITE_SUPABASE_ANON_KEY
            </code>.
          </li>
          <li>
            <strong>4.</strong> Jalankan ulang aplikasi atau refresh halaman ini.
          </li>
        </ol>

        <button
          onClick={() => window.location.reload()}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          Muat Ulang Halaman
        </button>
      </div>
    </div>
  )
}

export default function Login({ onLogin }) {
  const [mode, setMode]             = useState('loading') // 'loading'|'setup'|'login'|'error'
  const [pin, setPin]               = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [storeName, setStoreName]   = useState('')
  const [error, setError]           = useState('')
  const [submitting, setSubmitting] = useState(false)

  const init = async () => {
    if (!isSupabaseConfigured) return
    setMode('loading')
    setError('')
    try {
      const settings = await getSettings()
      if (settings?.setup_done) {
        setMode('login')
      } else {
        setMode('setup')
      }
    } catch (err) {
      setError(err.message || 'Gagal terhubung ke Supabase.')
      setMode('error')
    }
  }

  useEffect(() => {
    init()
  }, [])

  if (!isSupabaseConfigured) {
    return <SupabaseConfigNotice />
  }

  // ── Setup PIN pertama kali ──────────────────────────────────────────────
  const handleSetup = async e => {
    e.preventDefault()
    setError('')
    if (!storeName.trim())      return setError('Nama kantin harus diisi.')
    if (!/^\d{4,6}$/.test(pin)) return setError('PIN harus 4–6 angka.')
    if (pin !== confirmPin)     return setError('PIN dan konfirmasi tidak sama.')

    setSubmitting(true)
    try {
      const pin_hash = await hashPin(pin)
      await saveSettings({
        pin_hash,
        store_name: storeName.trim(),
        last_backup_at: null,
        school_calendar: [],
        setup_done: true,
      })
      onLogin()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengaturan ke Supabase.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Login biasa ─────────────────────────────────────────────────────────
  const handleLogin = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const settings = await getSettings()
      if (!settings) return setError('Data tidak ditemukan. Coba muat ulang halaman.')
      const valid = await verifyPin(pin, settings.pin_hash)
      if (!valid) {
        setError('PIN salah. Coba lagi.')
        setPin('')
        return
      }
      onLogin()
    } catch (err) {
      setError(err.message || 'Gagal terhubung ke Supabase.')
    } finally {
      setSubmitting(false)
    }
  }

  if (mode === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <p className="text-orange-500 text-lg">Menghubungkan ke KantinKita…</p>
      </div>
    )
  }

  if (mode === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-8 text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Gagal Terhubung ke Supabase</h2>
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            {error}
          </p>
          <p className="text-xs text-gray-500 mb-5">
            Pastikan tabel sudah dibuat dengan menjalankan <code className="bg-gray-100 px-1 rounded">supabase/schema.sql</code> di SQL Editor Supabase dan koneksi internet aktif.
          </p>
          <button
            onClick={init}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-sm p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏪</div>
          <h1 className="text-2xl font-bold text-gray-800">KantinKita</h1>
          <p className="text-gray-500 text-sm mt-1">
            {mode === 'setup' ? 'Selamat datang! Ayo mulai setup.' : 'Masuk dengan PIN Anda'}
          </p>
        </div>

        {/* Form setup */}
        {mode === 'setup' && (
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Kantin / Toko
              </label>
              <input
                type="text"
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
                placeholder="contoh: Kantin Bu Ani"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Buat PIN (4–6 angka)
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-center text-xl tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ulangi PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-center text-xl tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 rounded-xl transition-colors mt-2"
            >
              {submitting ? 'Menyimpan…' : 'Mulai Gunakan KantinKita'}
            </button>
          </form>
        )}

        {/* Form login */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 text-center">
                Masukkan PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                autoFocus
                className="w-full border border-gray-300 rounded-lg px-3 py-3 text-center text-2xl tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {submitting ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
