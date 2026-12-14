import { request } from './client'

// Cajero: depósitos y retiradas (API.md §2 "Pagos"). Todo con sesión.
// `kind` es 'deposit' o 'withdrawal': ambos flujos comparten la forma de los endpoints.

function asList(message) {
  if (Array.isArray(message)) return message
  return Array.isArray(message?.items) ? message.items : []
}

/** Métodos de pago (`PaymentMethod`: key, name, logo, min, max, fields[], config…). */
export async function fetchPaymentMethods(kind, { signal } = {}) {
  return asList(await request(`/${kind}/methods`, { signal }))
}

/** Si se puede operar en la moneda activa: { currency, available, reason_code, supported_currencies }. */
export function fetchPaymentAvailability(kind, { signal } = {}) {
  return request(`/${kind}/availability`, { signal })
}

/** Qué puede hacer el jugador cuando el método no acepta su moneda. */
export function fetchPaymentProposal(kind, method, { signal } = {}) {
  return request(`/${kind}/proposal`, { params: { method }, signal })
}

/** POST /deposit o /withdrawal: { amount, method, ...campos del método }. */
export function submitPayment(kind, payload) {
  return request(`/${kind}`, { method: 'POST', json: payload })
}

/** Tarjetas del jugador para cobrar retiradas: { active, candidate, pending, cards }. */
export function fetchPayoutCards({ signal } = {}) {
  return request('/cards', { signal })
}

/** Activa (`activate`) o descarta (`dismiss`) una tarjeta. Devuelve el estado actualizado. */
export function updatePayoutCard(action, cardId) {
  return request(`/cards/${action}`, { method: 'POST', json: { card_id: cardId } })
}
