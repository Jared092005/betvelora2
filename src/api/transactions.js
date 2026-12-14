import { request } from './client'

// Historial de movimientos (API.md: GET /transactions). El backend usa estos valores:
//   GameType: 'recharge' (depósito), 'withdrawal', 'spin', 'bonus', 'conversion'…
//   Status:   'BET_REQUESTED' (pendiente), 'COMPLETED', 'REJECTED'
export const PENDING_STATUS = 'BET_REQUESTED'

export async function fetchTransactions({ type, status, page = 1, perPage = 20, signal } = {}) {
  const message = await request('/transactions', {
    params: { type, status, page, per_page: perPage },
    signal,
  })

  return {
    items: Array.isArray(message) ? message : message?.items ?? [],
    pagination: Array.isArray(message) ? null : message?.pagination ?? null,
  }
}
