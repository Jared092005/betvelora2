/**
 * Ruta interna a la que volver tras el login (`?next=`). Solo se aceptan rutas
 * de la propia app: nada de URLs absolutas ni `//dominio` (open redirect).
 */
export function safeNextPath(value, fallback = '/') {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//')) return fallback
  return value
}

export function loginPathFor(location) {
  const next = `${location.pathname}${location.search ?? ''}`
  return `/login?next=${encodeURIComponent(next)}`
}
