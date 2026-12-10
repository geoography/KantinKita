import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { addProduct, getAllProducts, getActiveSellers, addSeller } from '../db/database'

const CATEGORIES = [
  'Keripik',
  'Minuman',
  'Permen/Coklat',
  'Kue/Biskuit',
  'Mie Instan',
  'Lainnya',
]

export default function AddProduct() {
  const navigate = useNavigate()

  // Form state
  const [form, setForm] = useState({
    name:                   '',
    category:               '',
    buy_price:              '',
    sell_price:             '',
    initial_stock:          '',
    seller_id:              '',
    estimated_daily_sales:  '',
  })
  const [errors, setErrors]           = useState({})
  const [similarWarning, setSimilar]  = useState([])   // nama produk mirip
  const [sellers, setSellers]         = useState([])
  const [existingProducts, setExisting] = useState([])
  const [saving, setSaving]           = useState(false)

  // Form tambah seller baru (opsional)
  const [showNewSeller, setShowNewSeller]   = useState(false)
  const [newSellerName, setNewSellerName]   = useState('')
  const [newSellerPhone, setNewSellerPhone] = useState('')

  useEffect(() => {
    getActiveSellers().then(setSellers)
    getAllProducts().then(setExisting)
  }, [])

  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    setErrors(e => ({ ...e, [key]: undefined }))

    // Deteksi nama mirip saat mengetik nama
    if (key === 'name' && val.length >= 3) {
      const lower = val.toLowerCase()
      const similar = existingProducts.filter(p =>
        p.name.toLowerCase().includes(lower) ||
        lower.includes(p.name.toLowerCase().slice(0, 4))
      )
      setSimilar(similar.slice(0, 3))
    } else if (key === 'name') {
      setSimilar([])
    }
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())        e.name        = 'Nama produk wajib diisi'
    if (!form.category)           e.category    = 'Pilih kategori'
    if (!form.buy_price)          e.buy_price   = 'Harga beli wajib diisi'
    if (isNaN(Number(form.buy_price)) || Number(form.buy_price) <= 0)
                                  e.buy_price   = 'Harga beli harus angka positif'
    if (!form.sell_price)         e.sell_price  = 'Harga jual wajib diisi'
    if (isNaN(Number(form.sell_price)) || Number(form.sell_price) <= 0)
                                  e.sell_price  = 'Harga jual harus angka positif'
    if (!form.initial_stock)      e.initial_stock = 'Stok awal wajib diisi'
    if (isNaN(Number(form.initial_stock)) || Number(form.initial_stock) < 0)
                                  e.initial_stock = 'Stok awal harus 0 atau lebih'
    if (form.estimated_daily_sales && isNaN(Number(form.estimated_daily_sales)))
                                  e.estimated_daily_sales = 'Harus berupa angka'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      await addProduct({
        name:                  form.name.trim(),
        category:              form.category,
        buy_price:             Number(form.buy_price),
        sell_price:            Number(form.sell_price),
        initial_stock:         Number(form.initial_stock),
        seller_id:             form.seller_id || null,
        estimated_daily_sales: form.estimated_daily_sales
          ? Number(form.estimated_daily_sales)
          : null,
      })
      navigate('/produk')
    } finally {
      setSaving(false)
    }
  }

  const handleAddSeller = async () => {
    if (!newSellerName.trim()) return
    const seller = await addSeller({ name: newSellerName.trim(), phone: newSellerPhone.trim() })
    setSellers(prev => [...prev, seller])
    setForm(f => ({ ...f, seller_id: seller.id }))
    setShowNewSeller(false)
    setNewSellerName('')
    setNewSellerPhone('')
  }

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate('/produk')}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          ← Kembali
        </button>
        <h1 className="text-2xl font-bold text-gray-800">➕ Tambah Produk Baru</h1>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">

        {/* Nama */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nama Produk <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="contoh: Chitato Sapi Panggang 68g"
            className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
              errors.name ? 'border-red-400' : 'border-gray-300'
            }`}
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}

          {/* Peringatan nama mirip */}
          {similarWarning.length > 0 && (
            <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-yellow-800 text-xs font-medium mb-1">
                ⚠️ Ada produk dengan nama mirip. Pastikan ini bukan duplikat:
              </p>
              <ul className="text-yellow-700 text-xs space-y-0.5">
                {similarWarning.map(p => (
                  <li key={p.id}>
                    • {p.name} {!p.is_active && <span className="text-gray-400">(nonaktif)</span>}
                  </li>
                ))}
              </ul>
              <p className="text-yellow-600 text-xs mt-1 italic">
                Anda tetap bisa melanjutkan jika ini memang produk berbeda.
              </p>
            </div>
          )}
        </div>

        {/* Kategori */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Kategori <span className="text-red-500">*</span>
          </label>
          <select
            value={form.category}
            onChange={e => set('category', e.target.value)}
            className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white ${
              errors.category ? 'border-red-400' : 'border-gray-300'
            }`}
          >
            <option value="">— Pilih kategori —</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
        </div>

        {/* Harga beli & jual */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Harga Beli (Rp) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={form.buy_price}
              onChange={e => set('buy_price', e.target.value)}
              placeholder="5500"
              className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
                errors.buy_price ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {errors.buy_price && <p className="text-red-500 text-xs mt-1">{errors.buy_price}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Harga Jual (Rp) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={form.sell_price}
              onChange={e => set('sell_price', e.target.value)}
              placeholder="7000"
              className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
                errors.sell_price ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {errors.sell_price && <p className="text-red-500 text-xs mt-1">{errors.sell_price}</p>}

            {/* Preview margin */}
            {form.buy_price && form.sell_price && Number(form.sell_price) > Number(form.buy_price) && (
              <p className="text-green-600 text-xs mt-1">
                Untung Rp {(Number(form.sell_price) - Number(form.buy_price)).toLocaleString('id-ID')} per pcs
              </p>
            )}
          </div>
        </div>

        {/* Stok awal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Stok Awal (pcs) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="0"
            value={form.initial_stock}
            onChange={e => set('initial_stock', e.target.value)}
            placeholder="24"
            className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
              errors.initial_stock ? 'border-red-400' : 'border-gray-300'
            }`}
          />
          {errors.initial_stock && (
            <p className="text-red-500 text-xs mt-1">{errors.initial_stock}</p>
          )}
          <p className="text-gray-400 text-xs mt-1">
            Jumlah stok yang ada sekarang saat produk pertama kali dicatat.
          </p>
        </div>

        {/* Seller (opsional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Supplier / Seller <span className="text-gray-400 font-normal">(opsional)</span>
          </label>
          <div className="flex gap-2">
            <select
              value={form.seller_id}
              onChange={e => set('seller_id', e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
            >
              <option value="">— Tidak dipilih —</option>
              {sellers.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewSeller(!showNewSeller)}
              className="text-sm text-orange-500 hover:text-orange-700 border border-orange-300 hover:border-orange-400 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              + Seller baru
            </button>
          </div>

          {/* Form tambah seller baru */}
          {showNewSeller && (
            <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg p-3 space-y-2">
              <p className="text-xs font-medium text-orange-800">Tambah seller baru:</p>
              <input
                type="text"
                placeholder="Nama seller"
                value={newSellerName}
                onChange={e => setNewSellerName(e.target.value)}
                className="w-full border border-orange-200 rounded px-2.5 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-400"
              />
              <input
                type="text"
                placeholder="No. HP (opsional)"
                value={newSellerPhone}
                onChange={e => setNewSellerPhone(e.target.value)}
                className="w-full border border-orange-200 rounded px-2.5 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-400"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddSeller}
                  className="text-sm bg-orange-500 text-white px-3 py-1.5 rounded hover:bg-orange-600 transition-colors"
                >
                  Simpan Seller
                </button>
                <button
                  onClick={() => setShowNewSeller(false)}
                  className="text-sm text-gray-500 px-3 py-1.5 rounded hover:bg-orange-100 transition-colors"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Perkiraan laku per hari (opsional, seed AI) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Kira-kira laku berapa per hari?{' '}
            <span className="text-gray-400 font-normal">(opsional)</span>
          </label>
          <input
            type="number"
            min="0"
            value={form.estimated_daily_sales}
            onChange={e => set('estimated_daily_sales', e.target.value)}
            placeholder="contoh: 8"
            className={`w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400 ${
              errors.estimated_daily_sales ? 'border-red-400' : 'border-gray-300'
            }`}
          />
          {errors.estimated_daily_sales && (
            <p className="text-red-500 text-xs mt-1">{errors.estimated_daily_sales}</p>
          )}
          <p className="text-gray-400 text-xs mt-1">
            Tebakan Anda akan dipakai sementara sebelum ada cukup data penjualan.
          </p>
        </div>

        {/* Tombol simpan */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={() => navigate('/produk')}
            className="flex-1 border border-gray-300 text-gray-600 font-medium py-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {saving ? 'Menyimpan…' : 'Simpan Produk'}
          </button>
        </div>
      </div>
    </div>
  )
}
