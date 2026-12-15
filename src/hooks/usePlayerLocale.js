import { useCallback, useEffect, useState } from 'react'

import { fetchPlayerLocale, peekPlayerLocale } from '../api/locale'
import { useAuth } from '../auth/AuthContext'

/**
 * Moneda, idioma y monederos de la cuenta (GET /my-profile/locale).
 * - locale: la respuesta, o null mientras carga / sin sesión.
 * - error: el fallo de la última carga (p. ej. el backend no tiene el endpoint).
 * - reload(): vuelve a pedirla sin caché.
 * - setLocale(data): aplica la respuesta de un guardado sin volver a pedirla.
 */
export function usePlayerLocale({ enabled = true } = {}) {
  const { status, user } = useAuth()
  const active = enabled && status === 'authenticated'
  const [nonce, setNonce] = useState(0)
  // La clave incluye al jugador: lo cargado para otra cuenta nunca se muestra.
  const requestKey = active ? `${user?.Id ?? user?.Username ?? ''}|${nonce}` : null
  const [state, setState] = useState({ key: null, locale: null, error: null })

  useEffect(() => {
    if (!requestKey) return undefined

    let alive = true

    fetchPlayerLocale({ force: nonce > 0 })
      .then((locale) => {
        if (alive) setState({ key: requestKey, locale, error: null })
      })
      .catch((error) => {
        if (alive) setState({ key: requestKey, locale: null, error })
      })

    return () => {
      alive = false
    }
  }, [requestKey, nonce])

  const current = state.key === requestKey ? state : null
  const locale = active ? (current?.locale ?? peekPlayerLocale()) : null

  const reload = useCallback(() => setNonce((value) => value + 1), [])
  const setLocale = useCallback(
    (data) => setState({ key: requestKey, locale: data, error: null }),
    [requestKey],
  )

  return {
    locale,
    error: current?.error ?? null,
    loading: active && !locale && !current?.error,
    reload,
    setLocale,
  }
}
