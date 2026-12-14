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
