import { cached, clearCacheByPrefix, peekCache } from './cache'
import { request } from './client'

// Moneda e idioma de la cuenta, monederos y conversiones (mismos endpoints que frontend/,
// template-v1/lib/locale.js). No están en API.md.
//
//   GET  /my-profile/locale
//        → { currency: { current, default, chain_default, chain_default_available, pinned,
//                        allowed[], wallets[{ currency, balance, active, enabled }], can_switch },
//            language: { current, default, chain_default, follows, allowed[] } }
//   PUT  /my-profile/locale/language  { language | null }        (null = seguir el del sitio)
//   PUT  /my-profile/locale/currency  { currency } | { follow_default: true }
//   POST /my-profile/wallets/convert            (conversión entre monederos)
//   POST /my-profile/locale/currency/convert    (cambiar de moneda convirtiendo el saldo)
//
// Los rechazos llegan con `message` = { reason_code, message, … } (409/422/404, o 200 con
// status false): no se ha cambiado nada. Ver utils/locale.js para los textos.

const CACHE_KEY = 'player:locale'
const LOCALE_TTL = 60 * 1000

/** Configuración de moneda e idioma de la cuenta. `force` ignora la copia en caché. */
export function fetchPlayerLocale({ force = false } = {}) {
  if (force) clearCacheByPrefix(CACHE_KEY)
  return cached(CACHE_KEY, () => request('/my-profile/locale'), LOCALE_TTL)
}

/** Última respuesta de GET /my-profile/locale, si la hay (sin pedir nada). */
export function peekPlayerLocale() {
  return peekCache(CACHE_KEY)
}

/** Guarda el nuevo estado devuelto por un PUT/POST para que las demás pantallas lo vean. */
function remember(locale) {
  clearCacheByPrefix(CACHE_KEY)
  if (locale && typeof locale === 'object') cached(CACHE_KEY, () => locale, LOCALE_TTL)
  return locale
}

/** Idioma de la cuenta (código del sitio, p. ej. "es_ES"); null = seguir el del sitio. */
export async function savePlayerLanguage(language) {
  return remember(await request('/my-profile/locale/language', { method: 'PUT', json: { language } }))
}

export async function savePlayerCurrency(currency) {
  return remember(await request('/my-profile/locale/currency', { method: 'PUT', json: { currency } }))
}

/** "Usar la moneda por defecto": la cuenta sigue la del sitio y cambia con ella. */
export async function followDefaultCurrency() {
  return remember(await request('/my-profile/locale/currency', { method: 'PUT', json: { follow_default: true } }))
}

/** Una clave por operación confirmada: un doble envío o un reintento mueven el dinero una sola vez. */
export function idempotencyKey() {
  const random = crypto?.getRandomValues
    ? Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
    : `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`
  return `pc-${random}`.slice(0, 64)
}

/** Presupuesto de una conversión entre monederos. `amount` = número o 'all'. */
export function previewConversion(from, to, amount) {
  return request('/my-profile/wallets/convert', { method: 'POST', json: { from, to, amount, preview: true } })
}

/** Ejecuta exactamente el presupuesto confirmado (importe y tipo de cambio). */
export async function executeConversion(quote, key) {
  const result = await request('/my-profile/wallets/convert', {
    method: 'POST',
    json: { from: quote.from, to: quote.to, amount: quote.amount, expected_rate: quote.rate, idempotency_key: key },
  })
  clearCacheByPrefix(CACHE_KEY)
  return result
}

/**
 * Cambiar de moneda convirtiendo el saldo. `amount`: null = todo el saldo de la
 * moneda activa; un número = solo ese importe.
 */
export function previewSwitchConvert(currency, amount = null) {
  return request('/my-profile/locale/currency/convert', {
    method: 'POST',
    json: { currency, preview: true, ...(amount === null ? {} : { amount }) },
  })
}

export async function executeSwitchConvert(currency, quote, key, amount = null) {
  const result = await request('/my-profile/locale/currency/convert', {
    method: 'POST',
    json: {
      currency,
      expected_amount: quote ? quote.amount : 0,
      expected_rate: quote ? quote.rate : 1,
      idempotency_key: key,
      ...(amount === null ? {} : { amount }),
    },
  })
  remember(result?.locale ?? null)
  return result
}
