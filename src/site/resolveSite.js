import { API_BASE_URL, setSiteBrand } from '../api/client'

// Qué sitio (marca) es este dominio, como frontend/ (public/index.html + site/resolve-site.js):
// una misma compilación sirve a varios sitios y cada dominio carga su configuración, colores y logo.
//
//   GET /site/resolve?host=<dominio>  →  { site_id }   ·   404 / status false = no registrado
//
// Prioridad, de mayor a menor:
//   1. ?site=<id> en la URL: se usa tal cual y se recuerda (devSiteId). ?site=auto lo borra.
//   2. El sitio del dominio. Primera visita: la app no se monta hasta saberlo. Siguientes:
//      se usa el id guardado y se confirma en segundo plano; si cambió, se recarga la página.
//   3. Un ?site= recordado de antes, solo si el dominio no está registrado (p. ej. localhost).
// Sin nada de eso se muestra "Dominio no configurado".

const TIMEOUT_MS = 10 * 1000
const OVERRIDE_KEY = 'devSiteId'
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

function readStorage(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  try {
    if (value) window.localStorage.setItem(key, value)
    else window.localStorage.removeItem(key)
  } catch {
    // Modo privado: se pregunta en cada visita.
  }
}

/**
 * ?site= de la URL: antes del hash (/?site=12#/casino) o dentro de él (#/casino?site=12),
 * porque con HashRouter la ruta y su query viven en el hash.
 */
function siteParam() {
  const fromSearch = new URLSearchParams(window.location.search).get('site')
  if (fromSearch) return fromSearch.trim()
  const hashQuery = window.location.hash.split('?')[1] || ''
  return (new URLSearchParams(hashQuery).get('site') || '').trim()
}

/** ?site=<id> pedido en esta carga ('' si no hay). Lo recuerda, o lo olvida con ?site=auto. */
function readOverride() {
  const value = siteParam()
  if (value === 'auto') {
    writeStorage(OVERRIDE_KEY, null)
    return ''
  }
  if (!/^[0-9]+$/.test(value)) return ''
  writeStorage(OVERRIDE_KEY, value)
  return value
}

/** Fija el sitio antes de montar la app. Rechaza si el dominio no está registrado o la API no responde. */
export async function resolveSite() {
  const host = window.location.hostname

  const override = readOverride()
  if (override) {
    setSiteBrand(override)
    return
  }

  const stored = readStorage(OVERRIDE_KEY)
  const cached = readStorage(cacheKey(host))

  if (cached) {
    setSiteBrand(cached)
    // Confirmación en segundo plano: sin conexión se sigue con el sitio de la última vez.
    lookup(host)
      .then(({ id }) => {
        if (id === cached) return
        writeStorage(cacheKey(host), id)
        window.location.reload()
      })
      .catch(() => {})
    return
  }

  const { id } = await lookup(host)

  if (id) {
    if (stored && stored !== id) {
      console.warn(`[site] ignoring stale ?site= override ${stored}: ${host} is site ${id}. Use ?site=auto to clear it.`)
    }
    setSiteBrand(id)
    writeStorage(cacheKey(host), id)
    return
  }

  // Dominio no registrado: un ?site= recordado (pruebas locales) gana a la pantalla de error.
  if (stored) {
    console.warn(`[site] ${host} is not configured; using the remembered ?site= override ${stored}.`)
    setSiteBrand(stored)
    return
  }

  throw new DomainNotConfiguredError(host)
}
