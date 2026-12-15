// Tipos de bono. El backend los manda como número en /bonuses y /bonuses/active
// (0 depósito, 1 sin depósito, 2 giros gratis, 3 cashback) y como texto en las
// ofertas públicas y en /bonuses/mine ('DEPOSIT', 'FREE_SPINS', 'REGISTER'…).
const NUMERIC_TYPES = ['DEPOSIT', 'NO_DEPOSIT', 'FREE_SPINS', 'CASHBACK']

export const BONUS_TYPES = {
  DEPOSIT: { label: 'Deposit bonus', icon: 'fa-solid fa-coins' },
  NO_DEPOSIT: { label: 'No deposit bonus', icon: 'fa-solid fa-gift' },
  FREE_SPINS: { label: 'Free Spins', icon: 'fa-solid fa-rotate' },
  CASHBACK: { label: 'Cashback', icon: 'fa-solid fa-rotate-left' },
  REGISTER: { label: 'Welcome bonus', icon: 'fa-solid fa-champagne-glasses' },
}

const FALLBACK = { label: 'Promotion', icon: 'fa-solid fa-gift' }

export function bonusTypeKey(type) {
  if (typeof type === 'number') return NUMERIC_TYPES[type] ?? null
  if (typeof type === 'string' && /^\d+$/.test(type)) return NUMERIC_TYPES[Number(type)] ?? null
  return typeof type === 'string' ? type.toUpperCase() : null
}

export function bonusTypeMeta(type) {
  return BONUS_TYPES[bonusTypeKey(type)] ?? FALLBACK
}

/**
 * Lo que ofrece un bono, tal como lo manda el servidor (nada se inventa):
 * depósito y cashback en %, giros gratis en nº de giros, el resto en dinero.
 * Devuelve null si la API no trae la cifra.
 */
export function bonusValue(bonus, { formatMoney, t, raw = false }) {
  const key = bonusTypeKey(bonus?.type)
  const amount = Number(bonus?.amount)
  const spins = Number(bonus?.free_spins_total)

  // Ofertas públicas (/site/offers): la cifra tal como se subió, sin añadir % ni moneda
  // (mismo criterio que el frontend oficial: el backoffice no dice en qué unidad va).
  if (raw) return amount > 0 ? String(amount) : null

  if (key === 'FREE_SPINS') {
    const total = spins > 0 ? spins : amount
    return total > 0 ? `${total} ${t('Free Spins')}` : null
  }

  if (!(amount > 0)) return null
  if (key === 'DEPOSIT' || key === 'CASHBACK') return `${amount}%`
  return formatMoney(amount)
}

/** Estados de un bono del historial (/bonuses/mine). */
export const BONUS_STATUS = {
  ACTIVE: { label: 'Active', className: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300' },
  COMPLETED: { label: 'Completed', className: 'border-sky-500/30 bg-sky-950/30 text-sky-300' },
  EXPIRED: { label: 'Expired', className: 'border-white/10 bg-white/[0.04] text-velora-muted' },
  CANCELLED: { label: 'Cancelled', className: 'border-white/10 bg-white/[0.04] text-velora-muted' },
}

export function formatBonusDate(value, language) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date)
}

/**
 * Qué hacer con el banner que se subió en el backoffice:
 * - 'image' → imagen; 'html' → banner interactivo (.html) en un iframe aislado;
 * - null → no se puede mostrar (vacío, o una ruta local tipo file:///C:/… que ningún
 *   navegador puede cargar desde la web).
 */
export function bannerSource(url) {
  if (typeof url !== 'string' || !url.trim()) return null

  try {
    const parsed = new URL(url.trim(), window.location.origin)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return { url: parsed.href, kind: /\.html?$/i.test(parsed.pathname) ? 'html' : 'image' }
  } catch {
    return null
  }
}
