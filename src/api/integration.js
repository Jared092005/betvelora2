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
 * Resuelve { url, embed } o lanza un Error con `.code` ('GAME_CURRENCY_UNSUPPORTED'…)
 * y, para ese caso, `.compatible` / `.accepted` con las monedas.
 */
export async function requestLaunch({ token, gameId, site, signal }) {
  if (!INTEGRATION_URL || !gameId) throw new Error('launch_not_configured')

  const guest = !token
  const params = new URLSearchParams({ direct: '1' })
  if (guest && site) params.set('site', site)

  const response = await fetch(
    `${INTEGRATION_URL}/launch/${encodeURIComponent(guest ? 'demo' : token)}/${encodeURIComponent(gameId)}?${params}`,
    { signal },
  )
  const data = await response.json().catch(() => null)

  // Un 200 puede ser un fallo: manda el indicador `status`, no el código HTTP.
  if (data?.status && data?.message?.url) {
    return { url: data.message.url, embed: data.message.embed || null }
  }

  const error = new Error(typeof data?.message === 'string' ? data.message : 'launch_failed')
  error.code = data?.code || null
  error.compatible = Array.isArray(data?.compatible_currencies) ? data.compatible_currencies : []
  error.accepted = Array.isArray(data?.accepted_currencies) ? data.accepted_currencies : []
  throw error
}
