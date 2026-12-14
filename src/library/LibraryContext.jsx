import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { addFavorite, fetchFavoriteIds, removeFavorite } from '../api/playerGames'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/ToastContext'
import { useLanguage } from '../i18n/LanguageContext'

// Favoritos de invitado: viven en el navegador y se suben a la cuenta al iniciar sesión.
const STORAGE_KEY = 'velora-library'
// Si la lista de favoritos de la cuenta no llega, se vuelve a intentar pasado este tiempo.
const RETRY_MS = 15 * 1000
const NO_IDS = new Set()

const LibraryContext = createContext(null)

function readGuestFavorites() {
  if (typeof window === 'undefined') return []

  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}')
    return Array.isArray(parsed.favorites) ? parsed.favorites : []
  } catch {
    return []
  }
}

function toStoredGame(game) {
  return {
    id: game.id,
    name: game.name,
    provider: game.provider,
    providerId: game.providerId,
    image: game.image,
    type: game.type,
    live: Boolean(game.live),
    slug: game.slug ?? '',
  }
}

function withId(ids, id, present) {
  const next = new Set(ids)
  if (present) next.add(id)
  else next.delete(id)
  return next
}

/**
 * Lista de favoritos de la cuenta + subida de los favoritos de invitado que la
 * cuenta aún no tiene. Devuelve los IDs finales y qué juegos locales se subieron.
 */
async function syncAccountFavorites(guestFavorites) {
  const serverIds = await fetchFavoriteIds()
  const known = new Set(serverIds)
  const localOnly = guestFavorites.filter((game) => game?.id && !known.has(String(game.id)))

  const results = await Promise.allSettled(localOnly.map((game) => addFavorite(game.id)))
  const uploaded = localOnly
    .filter((_, index) => results[index].status === 'fulfilled')
    .map((game) => String(game.id))

  return { ids: new Set([...serverIds, ...uploaded]), uploaded: new Set(uploaded) }
}

export function LibraryProvider({ children }) {
  const { auth, isAuthenticated } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const token = isAuthenticated ? auth?.token ?? null : null

  const [guestFavorites, setGuestFavorites] = useState(readGuestFavorites)
  // Favoritos de la cuenta. Se guardan junto al token al que pertenecen: si el token
  // cambia, lo guardado deja de valer sin tener que borrarlo a mano.
  const [account, setAccount] = useState({ token: null, ids: NO_IDS, status: 'idle' })
  const [syncAttempt, setSyncAttempt] = useState(0)
  const guestFavoritesRef = useRef(guestFavorites)
  const pendingRef = useRef(new Set())

  useEffect(() => {
    guestFavoritesRef.current = guestFavorites
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ favorites: guestFavorites }))
    } catch {
      // Almacenamiento no disponible: los favoritos de invitado duran lo que la pestaña.
    }
  }, [guestFavorites])

  const current =
    token && account.token === token
      ? account
      : { token, ids: NO_IDS, status: token ? 'loading' : 'idle' }

  // Al iniciar sesión (o cambiar de cuenta): lista de la cuenta + subida de los de invitado.
  useEffect(() => {
    if (!token) return undefined

    let cancelled = false
    let retryTimer = null

    syncAccountFavorites(guestFavoritesRef.current)
      .then(({ ids, uploaded }) => {
        if (cancelled) return
        setAccount({ token, ids, status: 'ready' })
        // Los que ya están en la cuenta dejan de guardarse como invitado.
        if (uploaded.size > 0) {
          setGuestFavorites((list) => list.filter((game) => !uploaded.has(String(game.id))))
        }
      })
      .catch(() => {
        if (cancelled) return
        setAccount({ token, ids: NO_IDS, status: 'error' })
        retryTimer = window.setTimeout(() => setSyncAttempt((value) => value + 1), RETRY_MS)
      })

    return () => {
      cancelled = true
      if (retryTimer) window.clearTimeout(retryTimer)
    }
  }, [token, syncAttempt])

  const isFavorite = useCallback(
    (gameId) => {
      if (gameId === undefined || gameId === null) return false
      if (token) return current.ids.has(String(gameId))
      return guestFavorites.some((game) => String(game.id) === String(gameId))
    },
    [token, current.ids, guestFavorites],
  )

  const toggleFavorite = useCallback(
    (game) => {
      if (!game?.id) return
      const id = String(game.id)

      if (!token) {
        setGuestFavorites((list) =>
          list.some((item) => String(item.id) === id)
            ? list.filter((item) => String(item.id) !== id)
            : [toStoredGame(game), ...list],
        )
        return
      }

      // Con la lista de la cuenta sin cargar, el estado actual sería una suposición:
      // actuar sobre ella podría quitar un favorito que se quería marcar.
      if (current.status !== 'ready' || pendingRef.current.has(id)) return

      const wasFavorite = current.ids.has(id)
      const setPresent = (present) =>
        setAccount((previous) =>
          previous.token === token ? { ...previous, ids: withId(previous.ids, id, present) } : previous,
        )

      // Se pinta al momento; si la API lo rechaza, se deshace y se avisa.
      pendingRef.current.add(id)
      setPresent(!wasFavorite)

      const requestChange = wasFavorite ? removeFavorite(id) : addFavorite(id)

      requestChange
        .catch(() => {
          setPresent(wasFavorite)
          toast.error({
            title: t('Favorites'),
            message: wasFavorite
              ? t('Could not remove the game from your favorites. Please try again.')
              : t('Could not add the game to your favorites. Please try again.'),
            closeLabel: t('Close'),
          })
        })
        .finally(() => {
          pendingRef.current.delete(id)
        })
    },
    [token, current.status, current.ids, toast, t],
  )

  const value = useMemo(
    () => ({
      // Juegos favoritos guardados como invitado (con sesión, la lista sale de la API).
      guestFavorites,
      isFavorite,
      toggleFavorite,
      // false mientras llega la lista de la cuenta: el corazón no debe afirmar nada.
      favoritesReady: !token || current.status === 'ready',
      favoritesStatus: current.status,
      favoriteCount: token ? current.ids.size : guestFavorites.length,
    }),
    [guestFavorites, isFavorite, toggleFavorite, token, current.status, current.ids],
  )

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLibrary() {
  const context = useContext(LibraryContext)

  if (!context) {
    throw new Error('useLibrary must be used within LibraryProvider')
  }

  return context
}
