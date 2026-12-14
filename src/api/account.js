import { request } from './client'

// Cuenta del jugador: mensajes, límites de juego responsable y verificación (KYC).
// Todo necesita sesión (API.md §2 "Mensajes", "Límites", "Verificación").

/* ---------- Mensajes ---------- */

/** Bandeja paginada. Ojo: este endpoint usa `limit` y devuelve { data, total, page, totalPages }. */
export async function fetchMessages({ page = 1, limit = 20, signal } = {}) {
  const message = await request('/messages', { params: { page, limit }, signal })

  return {
    items: Array.isArray(message?.data) ? message.data : [],
    total: Number(message?.total) || 0,
    page: Number(message?.page) || page,
    totalPages: Math.max(1, Number(message?.totalPages) || 1),
  }
}

/** Detalle de un mensaje. Abrirlo lo marca como leído en el servidor. */
export function fetchMessage(id, { signal } = {}) {
  return request(`/messages/${encodeURIComponent(id)}`, { signal })
}

export async function fetchUnreadCount({ signal } = {}) {
  const message = await request('/messages/unread-count', { signal })
  return Number(message?.count) || 0
}

/* ---------- Límites (juego responsable) ---------- */

export const LIMIT_TYPES = [
  'deposit_daily',
  'deposit_weekly',
  'deposit_monthly',
  'loss_daily',
  'loss_weekly',
  'loss_monthly',
  'session_duration',
]

export async function fetchLimits({ signal } = {}) {
  const message = await request('/limits', { signal })
  return Array.isArray(message) ? message : Array.isArray(message?.items) ? message.items : []
}

/** Crea un límite: { type, amount } (en minutos para `session_duration`). */
export function saveLimit({ type, amount }) {
  return request('/limits', { method: 'POST', json: { type, amount } })
}

export function deleteLimit(type) {
  return request(`/limits/${encodeURIComponent(type)}`, { method: 'DELETE' })
}

/* ---------- Verificación (KYC) ---------- */

export const DOCUMENT_TYPES = ['identity', 'address', 'selfie']

/** { status: 'unverified' | 'pending' | 'verified' | 'rejected', documents: [{ type, status, … }] } */
export async function fetchVerification({ signal } = {}) {
  const message = await request('/verification', { signal })

  return {
    status: message?.status ?? 'unverified',
    documents: Array.isArray(message?.documents) ? message.documents : [],
  }
}

/** Subida multipart: `document` (archivo) + `type` (identity / address / selfie). */
export function uploadVerificationDocument({ file, type }) {
  const body = new FormData()
  body.append('document', file)
  body.append('type', type)
  // Sin Content-Type: el navegador pone el multipart con su boundary.
  return request('/verification/upload', { method: 'POST', body })
}
