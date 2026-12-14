import { request } from './client'

// Bonos y promociones (API.md §2 "Sitio" y "Bonos").
// Las ofertas del sitio y las invitaciones son públicas; el resto necesita sesión.

const asList = (message) => (Array.isArray(message) ? message : Array.isArray(message?.items) ? message.items : [])

/** Ofertas visibles del sitio, para quien aún no tiene cuenta. */
export async function fetchPublicOffers({ signal } = {}) {
  return asList(await request('/site/offers', { auth: false, signal }))
}

/** Nº de ofertas activas del sitio. */
export async function fetchOffersAvailable({ signal } = {}) {
  const message = await request('/site/offers-available', { auth: false, signal })
  return Number(message?.available) || 0
}

/** Oferta a la que lleva un enlace de invitación (`?invite=<token>`). */
export function fetchInviteOffer(token, { signal } = {}) {
  return request(`/site/invite/${encodeURIComponent(token)}`, { auth: false, signal })
}

/** Campañas que el jugador puede reclamar. */
export async function fetchBonusCampaigns({ signal } = {}) {
  return asList(await request('/bonuses', { signal }))
}

/** Bono activo del jugador, o null si no tiene. */
export async function fetchActiveBonus({ signal } = {}) {
  const message = await request('/bonuses/active', { signal })
  return message && typeof message === 'object' && !Array.isArray(message) ? message : null
}

/** Historial de bonos del jugador. */
export async function fetchMyBonuses({ signal } = {}) {
  return asList(await request('/bonuses/mine', { signal }))
}

export function claimBonus(id) {
  return request(`/bonuses/${encodeURIComponent(id)}/claim`, { method: 'POST' })
}

export function cancelActiveBonus() {
  return request('/bonuses/active/cancel', { method: 'POST' })
}
