import { getSiteBrand } from '../api/client'
import { useSiteConfig } from './SiteConfigContext'

// Logo y nombre del sitio desde el backoffice (config.branding). Sin ellos, los de Velora.

export const DEFAULT_LOGO = '/logoBetVelora.png'
export const DEFAULT_SITE_NAME = 'Velora Casino'

const cacheKey = () => `site-branding:${getSiteBrand()}`

/**
 * URL utilizable de un recurso del backoffice: absoluta (https://…) tal cual, o una ruta
 * del propio dominio ("/velora-logo.svg", como en frontend/). Cualquier otra cosa se descarta.
 */
export function resolveAsset(url) {
  const value = typeof url === 'string' ? url.trim() : ''
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) return value
  return ''
}

function readCachedBranding() {
  try {
    return JSON.parse(window.localStorage.getItem(cacheKey()) || 'null')
  } catch {
    return null
  }
}

/** Recuerda el logo y el nombre del sitio para pintarlos en la pantalla de carga de la próxima visita. */
export function rememberBranding(branding) {
  try {
    const value = { logo: resolveAsset(branding?.logo), siteName: branding?.site_name || '' }
    window.localStorage.setItem(cacheKey(), JSON.stringify(value))
  } catch {
    // Sin localStorage: la pantalla de carga usa el logo por defecto.
  }
}

/** { logo, siteName } del sitio: la configuración si ya llegó, si no lo de la última visita. */
export function useBranding() {
  const { config } = useSiteConfig()
  const cached = config ? null : readCachedBranding()

  return {
    logo: resolveAsset(config?.branding?.logo) || cached?.logo || DEFAULT_LOGO,
    siteName: config?.branding?.site_name || cached?.siteName || DEFAULT_SITE_NAME,
  }
}
