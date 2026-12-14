import { cached } from './cache'
import { request } from './client'

// Ganadores recientes de todo el sitio para el banner "Ganadores del mes".
//
// La API todavía no tiene este endpoint (comprobado: /site/winners, /games/winners,
// /winners… no existen). Cuando el backend lo publique, basta con poner su ruta en
// el .env, sin tocar código:
//   VITE_WINNERS_PATH=/site/winners
// Mientras no esté configurado no se hace ninguna petición y el banner no aparece.
const configuredPath = import.meta.env.VITE_WINNERS_PATH?.trim() ?? ''

export const WINNERS_PATH = configuredPath
  ? `/${configuredPath.replace(/^\/+/, '')}`
  : ''

const WINNERS_TTL = 60 * 1000

/** Lista de ganancias recientes (array o { items }). [] si no hay endpoint configurado. */
export function fetchRecentWinners({ limit = 12 } = {}) {
  if (!WINNERS_PATH) return Promise.resolve([])

  return cached(
    `winners:${limit}`,
    async () => {
      const message = await request(WINNERS_PATH, { auth: false, params: { limit } })
      return Array.isArray(message) ? message : Array.isArray(message?.items) ? message.items : []
    },
    WINNERS_TTL,
  )
}
