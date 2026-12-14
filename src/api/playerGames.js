import { request } from './client'
import { normalizeList } from './games'

// Favoritos e historial del jugador (API.md §2 "Favoritos e historial").
// Todos necesitan sesión: client.js añade el Bearer. Nada de esto se cachea,
// porque cambia con cada acción del jugador.

/** IDs de los juegos favoritos, como texto (la API puede mandar números). */
export async function fetchFavoriteIds({ signal } = {}) {
  const message = await request('/player-games/favorite-ids', { signal })
  const ids = Array.isArray(message) ? message : message?.items ?? []
  return ids.map((id) => String(id))
}

export function addFavorite(gameId) {
  return request(`/player-games/favorites/${encodeURIComponent(gameId)}`, { method: 'POST' })
}

export function removeFavorite(gameId) {
  return request(`/player-games/favorites/${encodeURIComponent(gameId)}`, { method: 'DELETE' })
}

async function fetchPlayerList(path, { page = 1, perPage = 24, signal } = {}) {
  const message = await request(path, { params: { page, per_page: perPage }, signal })

  return {
    items: normalizeList(message),
    // Si la lista llega sin paginar (array suelto), es la lista completa.
    pagination: Array.isArray(message) ? null : message?.pagination ?? null,
  }
}

/** Juegos favoritos del jugador (paginado). */
export function fetchFavoriteGames(options) {
  return fetchPlayerList('/player-games/favorites', options)
}

/** "Mis juegos": juegos que el jugador ha jugado (paginado). */
export function fetchPlayedGames(options) {
  return fetchPlayerList('/player-games/played', options)
}
