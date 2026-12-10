import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getSettings } from '../db/database'
import { daysBetween, todayStr, isoToLocalDateStr } from '../utils/calendar'

const NAV_ITEMS = [
  { to: '/',          label: 'Beranda',              icon: '🏠', end: true },
  { to: '/produk',    label: 'Daftar Produk',        icon: '📦' },
  { to: '/catat',     label: 'Catat Harian',         icon: '📝' },
  { to: '/riwayat',   label: 'Riwayat Catatan',      icon: '📜' },
  { to: '/penjualan', label: 'Info Penjualan',       icon: '📊' },
  { to: '/restock',   label: 'Rekomendasi Restock',  icon: '🛒' },
  { to: '/pengaturan',label: 'Pengaturan',           icon: '⚙️' },
]

export default function Layout({ children, onLogout }) {
  const [storeName, setStoreName]       = useState('KantinKita')
  const [backupWarning, setBackupWarning] = useState(null) // null | number (hari) | 'never'
  const navigate = useNavigate()

  useEffect(() => {
    async function load() {
      const settings = await getSettings()
      if (!settings) return
      setStoreName(settings.store_name || 'KantinKita')

      const today = todayStr()
      if (!settings.last_backup_at) {
        setBackupWarning('never')
      } else {
        const days = daysBetween(isoToLocalDateStr(settings.last_backup_at), today)
        if (days >= 7) setBackupWarning(days)
      }
    }
    load()
  }, [])

  const handleLogout = () => {
    if (window.confirm('Keluar dari KantinKita?')) {
      onLogout()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-50">

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col fixed h-full z-10">

        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏪</span>
            <div className="min-w-0">
              <div className="font-bold text-gray-800 leading-tight">KantinKita</div>
              <div className="text-xs text-gray-500 truncate">{storeName}</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-orange-50 text-orange-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Keluar */}
        <div className="p-3 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <span>🔒</span>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* ── Konten Utama ────────────────────────────────────────────────── */}
      <main className="flex-1 ml-60 flex flex-col min-h-screen">

        {/* Banner peringatan cadangan */}
        {backupWarning && (
          <div className="bg-yellow-50 border-b border-yellow-200 px-6 py-2.5 flex items-center justify-between flex-shrink-0">
            <p className="text-sm text-yellow-800">
              💾{' '}
              {backupWarning === 'never'
                ? 'Belum ada cadangan data. Ekspor sekarang untuk jaga-jaga.'
                : `Sudah ${backupWarning} hari belum ada cadangan data.`}
            </p>
            <NavLink
              to="/pengaturan"
              className="text-sm font-semibold text-yellow-700 hover:text-yellow-900 underline ml-4 whitespace-nowrap"
            >
              Ekspor Sekarang →
            </NavLink>
          </div>
        )}

        <div className="flex-1 p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
