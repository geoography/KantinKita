import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getSettings } from '../db/database'
import { todayStr, formatDateLong } from '../utils/calendar'

const QUICK_LINKS = [
  { to: '/catat',      icon: '📝', label: 'Catat Harian',        desc: 'Isi barang masuk & sisa stok hari ini' },
  { to: '/produk',     icon: '📦', label: 'Daftar Produk',       desc: 'Lihat & kelola produk yang dijual' },
  { to: '/restock',    icon: '🛒', label: 'Rekomendasi Restock', desc: 'Produk apa yang perlu dibeli hari ini?' },
  { to: '/penjualan',  icon: '📊', label: 'Info Penjualan',      desc: 'Lihat ringkasan dan keuntungan' },
  { to: '/riwayat',    icon: '📜', label: 'Riwayat Catatan',     desc: 'Perbaiki catatan hari-hari sebelumnya' },
  { to: '/pengaturan', icon: '⚙️', label: 'Pengaturan',          desc: 'Ekspor cadangan & kelola kalender sekolah' },
]

export default function Dashboard() {
  const [storeName, setStoreName] = useState('')

  useEffect(() => {
    getSettings().then(s => {
      if (s?.store_name) setStoreName(s.store_name)
    })
  }, [])

  return (
    <div className="max-w-4xl">
      {/* Sapaan */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">
          Selamat datang{storeName ? `, ${storeName}` : ''}! 👋
        </h1>
        <p className="text-gray-500 mt-1">{formatDateLong(todayStr())}</p>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-4">
        {QUICK_LINKS.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-white border border-gray-200 rounded-xl p-5 hover:border-orange-300 hover:shadow-sm transition-all group"
          >
            <div className="text-3xl mb-2">{item.icon}</div>
            <div className="font-semibold text-gray-800 group-hover:text-orange-600 transition-colors">
              {item.label}
            </div>
            <div className="text-sm text-gray-500 mt-0.5">{item.desc}</div>
          </Link>
        ))}
      </div>

      {/* Info versi */}
      <p className="text-xs text-gray-400 mt-8">KantinKita — semua data tersimpan aman di Supabase</p>
    </div>
  )
}
