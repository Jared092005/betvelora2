import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { fetchProfile, loginRequest, registerRequest, updateProfileRequest } from '../api/auth'
import { clearCacheByPrefix } from '../api/cache'
import { ApiError, UNAUTHORIZED_EVENT } from '../api/client'
import { useLanguage } from '../i18n/LanguageContext'
import {
  clearStoredAuth,
  getStoredAuth,
  getStoredUser,
  setStoredAuth,
  setStoredUser,
} from './storage'

// Cada cuánto se comprueba que la sesión sigue viva. Detecta un cierre de sesión
// (p. ej. login en otro dispositivo) aunque el jugador no navegue.
const SESSION_CHECK_MS = 30 * 1000

const AuthContext = createContext(null)

function toSession(data) {
  if (!data?.Token) throw new ApiError('La respuesta del servidor no incluye la sesión.')

  return {
    token: data.Token,
    userId: data.Id ?? null,
    siteId: data.Sitefk ?? null,
    timestamp: new Date().toISOString(),
  }
}

// El perfil que se guarda nunca lleva el token: ese vive solo en `auth`.
function withoutToken(data) {
  if (!data || typeof data !== 'object') return null
  // eslint-disable-next-line no-unused-vars
  const { Token, ...profile } = data
  return profile
}

export function AuthProvider({ children }) {
  const { setLanguage } = useLanguage()
  const [auth, setAuth] = useState(getStoredAuth)
  const [user, setUser] = useState(() => (getStoredAuth() ? getStoredUser() : null))
  // 'checking' (hay token y se está validando) | 'authenticated' | 'guest'
  const [status, setStatus] = useState(() => (getStoredAuth() ? 'checking' : 'guest'))
  // Por qué terminó la última sesión sin que el jugador la cerrara ('expired').
  const [endReason, setEndReason] = useState(null)
  const tokenRef = useRef(auth?.token ?? null)
  // Petición de perfil en curso y momento de la última respuesta: evitan pedir
  // /my-profile varias veces a la vez cuando varias pantallas lo refrescan juntas.
  const profileRequestRef = useRef(null)
  const profileFetchedAtRef = useRef(0)

  const applySession = useCallback((nextAuth, profile) => {
    // La ficha de un juego depende del jugador (moneda admitida) y la moneda e idioma de
    // la cuenta son suyos: nada de eso se reutiliza entre sesiones.
    clearCacheByPrefix('game:')
    clearCacheByPrefix('player:')
    tokenRef.current = nextAuth.token
    setStoredAuth(nextAuth)
    setStoredUser(profile)
    setAuth(nextAuth)
    setUser(profile)
    setStatus('authenticated')
    setEndReason(null)
  }, [])

  const clearSession = useCallback((reason = null) => {
    clearCacheByPrefix('game:')
    clearCacheByPrefix('player:')
    tokenRef.current = null
    profileFetchedAtRef.current = 0
    clearStoredAuth()
    setAuth(null)
    setUser(null)
    setStatus('guest')
    setEndReason(reason)
  }, [])

  /**
   * Vuelve a pedir el perfil (y con él el saldo).
   * - Si ya hay una petición en curso, se reutiliza.
   * - `maxAgeMs`: si el último perfil es más reciente que eso, no se pide otra vez.
   */
  const refreshProfile = useCallback(async ({ maxAgeMs = 0 } = {}) => {
    const token = tokenRef.current
    if (!token) throw new ApiError('No hay sesión iniciada.', 401)

    if (profileRequestRef.current) return profileRequestRef.current

    if (maxAgeMs > 0 && Date.now() - profileFetchedAtRef.current < maxAgeMs) {
      return getStoredUser()
    }

    const pending = fetchProfile()
      .then((data) => {
        // La sesión pudo cerrarse mientras la petición estaba en vuelo.
        if (tokenRef.current !== token) return null

        const profile = withoutToken(data)
        profileFetchedAtRef.current = Date.now()
        setStoredUser(profile)
        setUser(profile)
        return profile
      })
      .finally(() => {
        profileRequestRef.current = null
      })

    profileRequestRef.current = pending
    return pending
  }, [])

  // Validación inicial del token guardado.
  useEffect(() => {
    if (!tokenRef.current) return

    refreshProfile()
      .then(() => setStatus('authenticated'))
      .catch((error) => {
        // Sin conexión no se tira la sesión: se sigue con el último perfil conocido.
        if (error instanceof ApiError && error.status === 0) {
          setStatus('authenticated')
          return
        }
        clearSession('expired')
      })
  }, [refreshProfile, clearSession])

  // Token rechazado por la API en cualquier petición (client.js emite el evento).
  useEffect(() => {
    const handleUnauthorized = () => {
      if (tokenRef.current) clearSession('expired')
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [clearSession])

  // Login o logout hecho en otra pestaña.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'auth') return

      const stored = getStoredAuth()

      if (!stored) {
        if (tokenRef.current) clearSession()
        return
      }

      if (stored.token !== tokenRef.current) {
        applySession(stored, getStoredUser())
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [applySession, clearSession])

  // Comprobación periódica de la sesión (y del saldo) mientras la pestaña está visible,
  // y al volver a ella o a la ventana (p. ej. tras pagar en la pasarela).
  useEffect(() => {
    if (status !== 'authenticated') return undefined

    const check = () => {
      if (document.visibilityState !== 'visible') return
      refreshProfile({ maxAgeMs: 5000 }).catch(() => {})
    }

    const interval = window.setInterval(check, SESSION_CHECK_MS)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [status, refreshProfile])

  const login = useCallback(
    async ({ username, password, token }) => {
      const data = await loginRequest({ username, password, token })

      // Los usuarios del backoffice reciben una URL de acceso al panel en vez de sesión.
      if (typeof data?.admin_redirect === 'string') {
        window.location.assign(data.admin_redirect)
        return new Promise(() => {})
      }

      const nextAuth = toSession(data)
      tokenRef.current = nextAuth.token
      setStoredAuth(nextAuth)

      let profile = withoutToken(data)

      try {
        profile = withoutToken(await fetchProfile())
        profileFetchedAtRef.current = Date.now()
      } catch {
        // Si /my-profile falla justo ahora, vale con los datos del login.
      }

      applySession(nextAuth, profile)

      // El idioma guardado en la cuenta manda sobre el de este navegador (como en frontend/).
      const accountLanguage = profile?.Language ?? data?.Language
      if (typeof accountLanguage === 'string' && accountLanguage) setLanguage(accountLanguage)

      return profile
    },
    [applySession, setLanguage],
  )

  const register = useCallback(
    async (fields) => {
      const data = await registerRequest(fields)

      // Algunos sitios inician sesión directamente al registrarse.
      if (data?.Token) {
        const nextAuth = toSession(data)
        applySession(nextAuth, withoutToken(data))
        refreshProfile().catch(() => {})
        return { loggedIn: true }
      }

      return { loggedIn: false }
    },
    [applySession, refreshProfile],
  )

  const logout = useCallback(() => clearSession(), [clearSession])

  /** Guarda cambios del perfil y deja el perfil actualizado en toda la app. */
  const updateProfile = useCallback(
    async (payload) => {
      const data = await updateProfileRequest(payload)
      const profile = data && typeof data === 'object' && !Array.isArray(data) ? withoutToken(data) : null

      // Si la API devuelve el perfil, se usa; si no, se vuelve a pedir.
      if (profile && (profile.Username || profile.Id)) {
        profileFetchedAtRef.current = Date.now()
        setStoredUser(profile)
        setUser(profile)
        return profile
      }

      return refreshProfile()
    },
    [refreshProfile],
  )

  const value = useMemo(
    () => ({
      auth,
      user,
      status,
      isAuthenticated: status === 'authenticated' || (status === 'checking' && Boolean(user)),
      endReason,
      clearEndReason: () => setEndReason(null),
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
    }),
    [auth, user, status, endReason, login, register, logout, refreshProfile, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
