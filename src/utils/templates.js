/**
 * Template kalimat untuk halaman Info Penjualan.
 * Semua teks dibuat dari template — tidak menggunakan LLM.
 */

export function salesChangeMessage(percentChange) {
  const pct = Math.abs(Math.round(percentChange))
  if (percentChange > 10) return `Penjualan naik ${pct}% dibanding periode sebelumnya 🎉`
  if (percentChange < -10) return `Penjualan turun ${pct}% dibanding periode sebelumnya`
  return 'Penjualan hampir sama dengan periode sebelumnya'
}

export function stockAlertMessage(productName, daysLeft) {
  if (daysLeft <= 0) return `Stok ${productName} sudah habis!`
  if (daysLeft === 1) return `Stok ${productName} diperkirakan habis besok`
  return `Stok ${productName} diperkirakan habis dalam ${daysLeft} hari sekolah`
}

export function topSellerMessage(productName, qty) {
  return `Produk terlaris: ${productName} (${qty} terjual)`
}

export function holidayImpactMessage(holidayCount) {
  if (holidayCount === 0) return null
  return `Ada ${holidayCount} hari libur minggu depan — kebutuhan stok lebih sedikit`
}

export function profitMessage(profit) {
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(profit)
  if (profit > 0) return `Keuntungan hari ini: ${formatted}`
  if (profit < 0) return `Kerugian hari ini: ${formatted}`
  return 'Hari ini impas (tidak untung tidak rugi)'
}

export function coldStartMessage(phase) {
  if (phase === 0) return 'Produk baru — belum bisa diprediksi (butuh minimal 4 hari data)'
  if (phase === 1) return 'Perkiraan awal — data belum cukup, angka mungkin kurang akurat'
  return null
}

export function restockUrgencyMessage(daysLeft) {
  if (daysLeft <= 0) return '🔴 Beli Sekarang'
  if (daysLeft <= 2) return '🟠 Segera beli'
  if (daysLeft <= 5) return '🟡 Perlu diisi segera'
  return '🟢 Masih cukup'
}
