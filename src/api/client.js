import { clearStoredAuth, getStoredAuth } from '../auth/storage'

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL

if (!configuredBaseUrl) {
  throw new Error(
    'Falta VITE_API_BASE_URL. Crea un archivo .env con la URL de la API.',
  )
}

export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, '')
// Sitio (marca) al que van todas las peticiones, en la cabecera `Brand`. Lo decide el
// dominio antes de montar la app (site/resolveSite.js); VITE_API_BRAND solo se usa si el
// dominio no está registrado en el backoffice (p. ej. localhost en desarrollo).
export const FALLBACK_BRAND = import.meta.env.VITE_API_BRAND || ''
let siteBrand = FALLBACK_BRAND

export function getSiteBrand() {
  return siteBrand
}

export function setSiteBrand(id) {
  siteBrand = String(id)
}

/** Evento que se emite cuando la API rechaza el token (sesión caducada o cerrada). */
export const UNAUTHORIZED_EVENT = 'auth:unauthorized'

export class ApiError extends Error {
  /**
   * - status: código HTTP (0 = sin conexión).
   * - code: código de error estable del backend, si lo manda (p. ej. INSUFFICIENT_BALANCE).
   * - data: cuerpo completo de la respuesta (puede traer `proposal`, `retryable`…).
   */
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
    this.code = data && typeof data.code === 'string' ? data.code : null
  }
}

function buildUrl(path, params) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${API_BASE_URL}${normalizedPath}`)

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      url.searchParams.set(key, String(value))
    })
  }

  return url.toString()
}

/**
 * La API devuelve el error en `message`: normalmente un texto, pero los errores de
 * validación pueden llegar como objeto `{ campo: ['error'] }` o como lista.
 */
function extractMessage(message, fallback) {
  if (typeof message === 'string' && message.trim()) return message

  if (Array.isArray(message)) {
    const text = message.filter((item) => typeof item === 'string').join(' ')
    return text || fallback
  }

  if (message && typeof message === 'object') {
    const text = Object.values(message)
      .flat()
      .filter((item) => typeof item === 'string')
      .join(' ')
    return text || fallback
  }

  return fallback
}

/**
 * Petición a la API.
 * - `json`: cuerpo que se envía serializado como JSON.
 * - `auth`: añade `Authorization: Bearer <token>` si hay sesión (por defecto sí).
 */
export async function request(path, { params, signal, json, auth = true, ...init } = {}) {
  const storedAuth = auth ? getStoredAuth() : null
  const headers = {
    Accept: 'application/json',
    Brand: siteBrand,
    'X-Requested-With': 'XMLHttpRequest',
    ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(storedAuth?.token ? { Authorization: `Bearer ${storedAuth.token}` } : {}),
    ...init.headers,
  }

  let response

  try {
    response = await fetch(buildUrl(path, params), {
      ...init,
      signal,
      headers,
      body: json !== undefined ? JSON.stringify(json) : init.body,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('No se pudo conectar con el servidor.')
  }

  if (response.status === 401 && storedAuth?.token) {
    clearStoredAuth()
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
  }

  let payload

  try {
    payload = await response.json()
  } catch {
    throw new ApiError('La respuesta del servidor no es válida.', response.status)
  }

  if (!response.ok) {
    throw new ApiError(
      extractMessage(payload?.message, 'No se pudo completar la petición.'),
      response.status,
      payload,
    )
  }

  if (!payload || payload.status !== true) {
    throw new ApiError(
      extractMessage(payload?.message, 'La API devolvió un error.'),
      response.status,
      payload,
    )
  }

  return payload.message
}
