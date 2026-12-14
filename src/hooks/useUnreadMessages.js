import { useCallback, useEffect, useState } from 'react'

import { fetchUnreadCount } from '../api/account'
import { useAuth } from '../auth/AuthContext'

// Cada cuánto se revisa si hay mensajes nuevos (mismo ritmo que el frontend oficial).
const POLL_MS = 30 * 1000

/** Evento que lanza la bandeja al abrir un mensaje, para que el contador baje al momento. */
export const MESSAGES_READ_EVENT = 'messages:read'

export function notifyMessagesRead() {
  window.dispatchEvent(new CustomEvent(MESSAGES_READ_EVENT))
}

/** Nº de mensajes sin leer del jugador (0 sin sesión o si la petición falla). */
export function useUnreadMessages() {
  const { auth, isAuthenticated } = useAuth()
  const token = isAuthenticated ? auth?.token ?? null : null
  const [state, setState] = useState({ token: null, count: 0 })

  const load = useCallback(() => {
    if (!token || document.visibilityState !== 'visible') return

    fetchUnreadCount()
      .then((count) => setState({ token, count }))
      .catch(() => {
        // Sin contador: el icono se queda sin número, no es motivo para molestar.
      })
  }, [token])

  useEffect(() => {
    if (!token) return undefined

    load()
    const interval = window.setInterval(load, POLL_MS)
    window.addEventListener(MESSAGES_READ_EVENT, load)
    document.addEventListener('visibilitychange', load)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener(MESSAGES_READ_EVENT, load)
      document.removeEventListener('visibilitychange', load)
    }
  }, [token, load])

  return token && state.token === token ? state.count : 0
}
