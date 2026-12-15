import { API_BASE_URL, FALLBACK_BRAND, setSiteBrand } from '../api/client'

// Qué sitio (marca) es este dominio, como frontend/ (site/resolve-site.js): una misma
// compilación sirve a varios sitios y cada dominio carga su configuración, colores y logo.
//
//   GET /site/resolve?host=<dominio>  →  { site_id }   ·   404 / status false = no registrado
//
// - Primera visita en un dominio: la app no se monta hasta saber el sitio.
// - Visitas siguientes: se usa el id guardado para este dominio y se confirma en segundo
//   plano; solo si el dominio ahora apunta a otro sitio se recarga la página.
// - Dominio no registrado (p. ej. localhost): se usa VITE_API_BRAND si está definido; si no,
//   se muestra "Dominio no configurado".

const TIMEOUT_MS = 10 * 1000
const cacheKey = (host) => `site_id:${host}`

export class DomainNotConfiguredError extends Error {
  constructor(host) {
    super(`Domain not configured: ${host}`)
    this.name = 'DomainNotConfiguredError'
    this.host = host
  }
}

/** { id } de un dominio registrado, { id: null } si no lo está; lanza si la API no responde. */
async function lookup(host) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(`${API_BASE_URL}/site/resolve?host=${encodeURIComponent(host)}`, {
      signal: controller.signal,
      credentials: 'omit',
    })
    const body = await response.json().catch(() => null)
    if (response.status === 404 || body?.status === false) return { id: null }
    const id = body?.status ? body.message?.site_id : null
    if (!response.ok || !id) throw new Error(`site lookup failed: HTTP ${response.status}`)
    return { id: String(id) }
  } finally {
    window.clearTimeout(timer)
  }
}

function readCache(host) {
  try {
    return window.localStorage.getItem(cacheKey(host))
  } catch {
    return null
  }
}

function writeCache(host, id) {
  try {
    if (id) window.localStorage.setItem(cacheKey(host), id)
    else window.localStorage.removeItem(cacheKey(host))
  } catch {
    // Modo privado: se pregunta en cada visita.
  }
}

/** Fija el sitio antes de montar la app. Rechaza si el dominio no está registrado o la API no responde. */
export async function resolveSite() {
  const host = window.location.hostname
  const cached = readCache(host)

  if (cached) {
    setSiteBrand(cached)
    // Confirmación en segundo plano: sin conexión se sigue con el sitio de la última vez.
    lookup(host)
      .then(({ id }) => {
        if (id === cached) return
        writeCache(host, id)
        window.location.reload()
      })
      .catch(() => {})
    return
  }

  const { id } = await lookup(host)

  if (id) {
    setSiteBrand(id)
    writeCache(host, id)
    return
  }

  if (FALLBACK_BRAND) {
    setSiteBrand(FALLBACK_BRAND)
    return
  }

  throw new DomainNotConfiguredError(host)
}
