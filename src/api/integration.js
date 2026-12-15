// Servidor de integración: es quien abre el juego del proveedor con la sesión del
// jugador. No forma parte de /service (API.md); el frontend oficial lo usa igual:
//   {INTEGRATION_URL}/launch/{token}/{gameId}  → página del juego, para un iframe.
const configuredUrl = import.meta.env.VITE_INTEGRATION_URL

export const INTEGRATION_URL = configuredUrl ? configuredUrl.replace(/\/+$/, '') : ''

/** URL de lanzamiento del juego, o null si falta la configuración, el token o el juego. */
export function buildLaunchUrl(token, gameId) {
  if (!INTEGRATION_URL || !token || !gameId) return null
  return `${INTEGRATION_URL}/launch/${encodeURIComponent(token)}/${encodeURIComponent(gameId)}`
}

/**
 * Pide la URL del proveedor como datos (`direct=1`) en lugar de abrir el lanzador en
 * el iframe: así el iframe va directo al proveedor y no sigue redirecciones nuestras.
 * Sin sesión se usa el jugador demo del sitio (`demo` + `site`), con saldo 0.
 *
 * Resuelve { url, embed } o lanza un Error con:
 * - `.code` ('GAME_CURRENCY_UNSUPPORTED'…) y, para ese caso, `.compatible` / `.accepted`;
 * - `.reason`: el motivo que da el servidor (p. ej. "Invalid token."), si lo da;
 * - `.status`: el código HTTP (0 = sin conexión).
 */
export async function requestLaunch({ token, gameId, site, signal }) {
  if (!INTEGRATION_URL || !gameId) {
    const error = new Error('launch_not_configured')
    error.status = 0
    error.reason = INTEGRATION_URL
      ? 'Betting is not configured for this site.'
      : 'The game server address is not configured (VITE_INTEGRATION_URL).'
    throw error
  }

  const guest = !token
  const params = new URLSearchParams({ direct: '1' })
  if (guest && site) params.set('site', site)

  let response
  try {
    response = await fetch(
      `${INTEGRATION_URL}/launch/${encodeURIComponent(guest ? 'demo' : token)}/${encodeURIComponent(gameId)}?${params}`,
      { signal },
    )
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    const error = new Error('launch_unreachable')
    error.status = 0
    error.reason = 'Could not connect to the game server.'
    throw error
  }

  const body = await response.text()
  let data = null
  try {
    data = JSON.parse(body)
  } catch {
    // No es JSON: el servidor devolvió su página de error (HTML).
  }

  // Un 200 puede ser un fallo: manda el indicador `status`, no el código HTTP.
  if (data?.status && data?.message?.url) {
    return { url: data.message.url, embed: data.message.embed || null }
  }

  const serverMessage = typeof data?.message === 'string' ? data.message : ''
  const error = new Error(serverMessage || 'launch_failed')
  error.status = response.status
  // Siempre un motivo: el texto del servidor, su código, el primer texto de un mensaje en
  // forma de objeto, el de su página de error (HTML) o, como último recurso, el código HTTP.
  error.reason =
    serverMessage ||
    (typeof data?.code === 'string' ? data.code : '') ||
    firstText(data?.message) ||
    (data ? '' : htmlErrorReason(body)) ||
    `HTTP ${response.status}`
  error.code = data?.code || null
  error.compatible = Array.isArray(data?.compatible_currencies) ? data.compatible_currencies : []
  error.accepted = Array.isArray(data?.accepted_currencies) ? data.accepted_currencies : []
  throw error
}

/** Primer texto dentro de un mensaje que llega como objeto o lista ({ error: ['…'] }). */
function firstText(value) {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object') return ''
  for (const item of Object.values(value)) {
    const text = firstText(item)
    if (text) return text
  }
  return ''
}

/**
 * Motivo de la página de error que devuelve el servidor de integración cuando no puede
 * lanzar ("Game unavailable" + "Invalid token."). Vacío si no se encuentra.
 */
function htmlErrorReason(html) {
  if (!html || typeof DOMParser === 'undefined') return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = (selector) => doc.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() || ''
  return text('.error-card p') || text('body p') || text('h1') || text('title')
}
