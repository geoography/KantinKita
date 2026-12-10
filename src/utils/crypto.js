/**
 * PIN hashing menggunakan Web Crypto API (SHA-256).
 * Tidak perlu library eksternal.
 */

const SALT = 'kantinkita_v1_'

export async function hashPin(pin) {
  const encoder = new TextEncoder()
  const data = encoder.encode(SALT + pin)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPin(pin, storedHash) {
  const pinHash = await hashPin(pin)
  return pinHash === storedHash
}
