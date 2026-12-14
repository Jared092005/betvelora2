import { useCallback, useEffect, useState } from 'react'

import { fetchFavoriteGames, fetchPlayedGames } from '../api/playerGames'
import { useAuth } from '../auth/AuthContext'

const FETCHERS = {
  favorites: fetchFavoriteGames,
  played: fetchPlayedGames,
}

function mergeUnique(previous, next) {
  const seen = new Set(previous.map((game) => game.id))
  return [...previous, ...next.filter((game) => game?.id && !seen.has(game.id) && seen.add(game.id))]
}

/**
 * Lista personal del jugador: `kind` = 'favorites' | 'played' ("Mis juegos").
 * Se pide al montar (y al cambiar de cuenta), siempre fresca, con "cargar más".
 */
export function usePlayerGames(kind, { perPage = 24, enabled = true } = {}) {
  const { auth } = useAuth()
  const token = auth?.token ?? null
  const fetcher = FETCHERS[kind]
  const active = Boolean(enabled && fetcher && token)
  const [nonce, setNonce] = useState(0)
  const requestKey = JSON.stringify([kind, token, perPage, nonce])
  const [state, setState] = useState({ key: null, items: [], page: 0, lastPage: 0, error: null })
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    if (!active) return undefined

    const controller = new AbortController()

    fetcher({ page: 1, perPage, signal: controller.signal })
      .then(({ items, pagination }) => {
        setState({
          key: requestKey,
          items: mergeUnique([], items),
          page: 1,
          lastPage: pagination?.last_page ?? 1,
          error: null,
        })
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: requestKey, items: [], page: 0, lastPage: 0, error })
      })

    return () => controller.abort()
  }, [active, fetcher, perPage, requestKey])

  const current =
    state.key === requestKey ? state : { key: requestKey, items: [], page: 0, lastPage: 0, error: null }
  const hasMore = active && current.page > 0 && current.page < current.lastPage

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return

    setLoadingMore(true)

    try {
      const nextPage = current.page + 1
      const { items, pagination } = await fetcher({ page: nextPage, perPage })

      setState((previous) =>
        previous.key === requestKey
          ? {
              ...previous,
              items: mergeUnique(previous.items, items),
              page: nextPage,
              lastPage: pagination?.last_page ?? previous.lastPage,
            }
          : previous,
      )
    } catch (error) {
      setState((previous) => (previous.key === requestKey ? { ...previous, error } : previous))
    } finally {
      setLoadingMore(false)
    }
  }, [hasMore, loadingMore, current.page, fetcher, perPage, requestKey])

  const reload = useCallback(() => setNonce((value) => value + 1), [])

  return {
    games: active ? current.items : [],
    loading: active && (state.key !== requestKey || loadingMore),
    error: active ? current.error : null,
    hasMore,
    loadMore,
    reload,
  }
}
