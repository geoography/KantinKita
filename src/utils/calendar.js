/**
 * Utilitas kalender sekolah.
 *
 * Aturan default:
 *   - Senin–Jumat = hari sekolah
 *   - Sabtu–Minggu = libur
 *
 * Kalender pengecualian (dari app_settings.school_calendar) hanya untuk:
 *   - Libur nasional di hari kerja  → type: 'libur'
 *   - Hari sekolah pengganti di akhir pekan → type selain 'libur'
 *   - Hari ujian / class meeting / ramadan (tetap dihitung hari sekolah,
 *     tapi AI pakai faktor koreksi) → type: 'ujian' | 'class_meeting' | 'ramadan'
 */

/**
 * Apakah tanggal (string "YYYY-MM-DD") adalah hari sekolah?
 * @param {string} dateStr
 * @param {Array}  exceptions - school_calendar dari settings
 */
export function isSchoolDay(dateStr, exceptions = []) {
  const exc = exceptions.find(e => e.date === dateStr)
  if (exc) {
    return exc.type !== 'libur'
  }
  const dow = new Date(dateStr + 'T00:00:00').getDay()
  return dow >= 1 && dow <= 5 // Mon=1 … Fri=5
}

/**
 * Tipe hari sekolah (untuk koreksi AI).
 * Returns: 'libur' | 'ujian' | 'class_meeting' | 'ramadan' | 'normal'
 */
export function getDayType(dateStr, exceptions = []) {
  const exc = exceptions.find(e => e.date === dateStr)
  if (exc) return exc.type
  const dow = new Date(dateStr + 'T00:00:00').getDay()
  if (dow === 0 || dow === 6) return 'libur'
  return 'normal'
}

/**
 * Hitung N hari kalender berikutnya yang merupakan hari sekolah,
 * dimulai dari startDate (inklusif).
 */
export function getNextSchoolDays(startDateStr, count, exceptions = []) {
  const result = []
  const cur = new Date(startDateStr + 'T00:00:00')
  while (result.length < count) {
    const ds = toDateStr(cur)
    if (isSchoolDay(ds, exceptions)) result.push(ds)
    cur.setDate(cur.getDate() + 1)
  }
  return result
}

/**
 * Konversi N hari sekolah dari startDate → tanggal kalender.
 * Jika nDays <= 0, kembalikan startDate.
 * Tanggal hasil tidak boleh < today (clamp ke hari ini).
 */
export function schoolDaysToCalendarDate(nDays, fromDateStr, exceptions = [], todayStr = null) {
  const today = todayStr || toDateStr(new Date())
  if (nDays <= 0) return today
  const dates = getNextSchoolDays(fromDateStr, nDays, exceptions)
  const result = dates[dates.length - 1] || fromDateStr
  return result < today ? today : result
}

/**
 * Hitung jumlah hari sekolah antara dua tanggal (inklusif keduanya).
 */
export function countSchoolDays(startDateStr, endDateStr, exceptions = []) {
  let count = 0
  const cur = new Date(startDateStr + 'T00:00:00')
  const end = new Date(endDateStr + 'T00:00:00')
  while (cur <= end) {
    if (isSchoolDay(toDateStr(cur), exceptions)) count++
    cur.setDate(cur.getDate() + 1)
  }
  return count
}

// ─── Format ───────────────────────────────────────────────────────────────

export function toDateStr(dateOrString) {
  if (typeof dateOrString === 'string') return dateOrString
  const year = dateOrString.getFullYear()
  const month = String(dateOrString.getMonth() + 1).padStart(2, '0')
  const day = String(dateOrString.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isoToLocalDateStr(isoOrDateStr) {
  if (!isoOrDateStr) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateStr)) return isoOrDateStr
  return toDateStr(new Date(isoOrDateStr))
}

export function todayStr() {
  return toDateStr(new Date())
}

export function formatDateLong(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDateShort(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

/**
 * Hitung selisih hari antara dua tanggal.
 */
export function daysBetween(dateStrA, dateStrB) {
  const a = new Date(dateStrA + 'T00:00:00')
  const b = new Date(dateStrB + 'T00:00:00')
  return Math.round((b - a) / (1000 * 60 * 60 * 24))
}
