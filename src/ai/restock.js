import {
  isSchoolDay, getDayType,
  schoolDaysToCalendarDate, todayStr, toDateStr, isoToLocalDateStr,
} from '../utils/calendar'

export const DAY_TYPE_FACTOR = {
  normal:        1.0,
  ujian:         0.6,
  class_meeting: 1.2,
  ramadan:       0.7,
  libur:         0.0,
}
export const RESTOCK_BUFFER_RATIO = 0.15
export const MOVING_AVG_WINDOW   = 14
export const COLD_START_DAYS     = 7     // hari sekolah pertama yang diabaikan
export const PHASE1_MIN_DAYS     = 4     // hari sekolah min untuk fase 1
export const PHASE2_MIN_DAYS     = 14    // hari sekolah min untuk fase 2
export const RESTOCK_SAFETY_DAYS = 2     // beli N hari sekolah sebelum habis
export const RESTOCK_HORIZON     = 7     // rencanakan untuk N hari sekolah ke depan

// ─── Fase cold start ──────────────────────────────────────────────────────
export function getColdStartPhase(productCreatedAt, filledSchoolDays) {
  // filledSchoolDays = jumlah hari sekolah yang sudah ada data sisa stok
  if (filledSchoolDays < PHASE1_MIN_DAYS) return 'phase0'
  if (filledSchoolDays < PHASE2_MIN_DAYS) return 'phase1'
  return 'phase2'
}

// ─── Ambil data penjualan per hari sekolah untuk satu produk ─────────────
function getFilledSchoolDays(productId, productCreatedAt, dailyLogs, exceptions) {
  const created = isoToLocalDateStr(productCreatedAt)
  return dailyLogs
    .filter(log => {
      if (log.date < created) return false
      if (!isSchoolDay(log.date, exceptions)) return false
      return log.end_of_day_stock?.some(e => e.product_id === productId && e.is_filled)
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

// ─── Hitung rata-rata bergerak ─────────────────────────────────────────────
export function computeMovingAverage(productId, productCreatedAt, dailyLogs, exceptions) {
  const filledDays = getFilledSchoolDays(productId, productCreatedAt, dailyLogs, exceptions)

  // Buang N hari sekolah pertama (cold start)
  const afterColdStart = filledDays.slice(COLD_START_DAYS)
  if (afterColdStart.length === 0) return null

  // Ambil window terakhir
  const window = afterColdStart.slice(-MOVING_AVG_WINDOW)
  const totalSold = window.reduce((sum, log) => {
    const entry = log.end_of_day_stock?.find(
      e => e.product_id === productId && e.is_filled
    )
    return sum + (entry?.sold_qty ?? 0)
  }, 0)

  return totalSold / window.length
}

// ─── Hitung rata-rata kategori (fallback fase 1) ───────────────────────────
function computeCategoryAverage(category, products, dailyLogs, exceptions) {
  const categoryProducts = products.filter(p => p.category === category && p.is_active)
  if (categoryProducts.length === 0) return null

  const avgs = categoryProducts
    .map(p => computeMovingAverage(p.id, p.created_at, dailyLogs, exceptions))
    .filter(v => v !== null)

  if (avgs.length === 0) return null
  return avgs.reduce((s, v) => s + v, 0) / avgs.length
}

// ─── Hitung stok saat ini ─────────────────────────────────────────────────
export function getCurrentStock(product, dailyLogs) {
  // Stok saat ini = sisa stok hari terakhir yang ada datanya
  const sorted = [...dailyLogs].sort((a, b) => b.date.localeCompare(a.date))

  for (const log of sorted) {
    const entry = log.end_of_day_stock?.find(
      e => e.product_id === product.id && e.is_filled
    )
    if (entry) {
      // Tambahkan barang masuk yang terjadi setelah log ini
      const laterIncoming = dailyLogs
        .filter(l => l.date > log.date)
        .flatMap(l => l.incoming || [])
        .filter(r => r.product_id === product.id)
        .reduce((s, r) => s + r.qty, 0)
      return entry.remaining_stock + laterIncoming
    }
  }

  // Belum ada catatan apapun → pakai stok awal + seluruh incoming
  const totalIncoming = dailyLogs
    .flatMap(l => l.incoming || [])
    .filter(r => r.product_id === product.id)
    .reduce((s, r) => s + r.qty, 0)
  return product.initial_stock + totalIncoming
}

// ─── Rekomendasi untuk satu produk ────────────────────────────────────────
export function computeProductRestock(product, dailyLogs, products, settings, liveStockMap = null) {
  const exceptions = settings?.school_calendar || []
  const today      = todayStr()

  const filledSchoolDays = getFilledSchoolDays(
    product.id, product.created_at, dailyLogs, exceptions
  )
  const phase = getColdStartPhase(product.created_at, filledSchoolDays.length)
  const currentStock =
    liveStockMap && liveStockMap[product.id] != null
      ? liveStockMap[product.id]
      : getCurrentStock(product, dailyLogs)

  // ── Fase 0: belum ada cukup data ──────────────────────────────────────
  if (phase === 'phase0') {
    return {
      product_id:    product.id,
      product_name:  product.name,
      category:      product.category,
      current_stock: currentStock,
      avg_daily:     null,
      restock_qty:   null,
      restock_date:  null,
      days_until_stockout: null,
      phase:         'phase0',
      message:       'Produk baru — belum bisa diprediksi (butuh minimal 4 hari data)',
    }
  }

  // ── Tentukan avg_daily ─────────────────────────────────────────────────
  let avg_daily = null
  let avgSource = 'data'

  if (phase === 'phase2') {
    avg_daily = computeMovingAverage(product.id, product.created_at, dailyLogs, exceptions)
  }

  if (avg_daily === null) {
    // Phase 1 atau moving average belum cukup → pakai tebakan mitra atau rata-rata kategori
    if (product.estimated_daily_sales) {
      avg_daily = product.estimated_daily_sales
      avgSource = 'tebakan'
    } else {
      avg_daily = computeCategoryAverage(product.category, products, dailyLogs, exceptions)
      avgSource = 'kategori'
    }
  }

  if (avg_daily === null || avg_daily <= 0) {
    return {
      product_id:    product.id,
      product_name:  product.name,
      category:      product.category,
      current_stock: currentStock,
      avg_daily:     0,
      restock_qty:   null,
      restock_date:  null,
      days_until_stockout: null,
      phase,
      message:       'Rata-rata penjualan nol — tidak perlu restock',
    }
  }

  // ── Hitung hari sekolah ke depan (horizon) ─────────────────────────────
  // Hitung berapa hari sekolah dalam RESTOCK_HORIZON hari sekolah ke depan,
  // dengan koreksi tipe hari
  let projectedSales = 0
  const lookAheadDates = []
  const cur = new Date(today + 'T00:00:00')
  let schoolDayCount = 0
  while (schoolDayCount < RESTOCK_HORIZON) {
    const ds = toDateStr(cur)
    if (isSchoolDay(ds, exceptions)) {
      const factor = DAY_TYPE_FACTOR[getDayType(ds, exceptions)] ?? 1.0
      projectedSales += avg_daily * factor
      lookAheadDates.push(ds)
      schoolDayCount++
    }
    cur.setDate(cur.getDate() + 1)
  }

  // ── Kebutuhan + buffer ─────────────────────────────────────────────────
  const needed     = projectedSales
  const withBuffer = needed * (1 + RESTOCK_BUFFER_RATIO)
  const restockQty = Math.max(0, Math.ceil(withBuffer - currentStock))

  // ── Hari sekolah sampai habis ──────────────────────────────────────────
  const daysUntilStockout = avg_daily > 0
    ? Math.floor(currentStock / avg_daily)
    : Infinity

  // ── Tanggal restock terbaik ────────────────────────────────────────────
  // Beli RESTOCK_SAFETY_DAYS hari sekolah sebelum habis
  const buyInDays  = Math.max(0, daysUntilStockout - RESTOCK_SAFETY_DAYS)
  // Konversi ke tanggal kalender, tidak boleh sebelum hari ini
  const restockDate = buyInDays === 0
    ? today
    : schoolDaysToCalendarDate(buyInDays, today, exceptions, today)

  const isUrgent = daysUntilStockout <= RESTOCK_SAFETY_DAYS

  return {
    product_id:    product.id,
    product_name:  product.name,
    category:      product.category,
    current_stock: currentStock,
    avg_daily:     Math.round(avg_daily * 10) / 10,
    avg_source:    avgSource,
    restock_qty:   restockQty,
    restock_date:  restockDate,
    days_until_stockout: daysUntilStockout === Infinity ? null : daysUntilStockout,
    is_urgent:     isUrgent,
    phase,
    message:       null,
  }
}

// ─── Rekomendasi semua produk aktif ───────────────────────────────────────
export function calculateAllRestockRecommendations(products, dailyLogs, settings, liveStockMap = null) {
  const activeProducts = products.filter(p => p.is_active)
  return activeProducts.map(p =>
    computeProductRestock(p, dailyLogs, activeProducts, settings, liveStockMap)
  )
}
