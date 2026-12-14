import { cached } from './cache'
import { request } from './client'

const SITE_CONFIG_TTL = 5 * 60 * 1000

const DEFAULT_FEATURES = {
  turnstile: { enabled: false, site_key: '', on_login: true, on_register: true },
  access: { private_site: false, global: false },
}

/**
 * Opciones de acceso del sitio, configuradas en el backoffice
 * (GET /site/game-structure → config.features):
 * - turnstile: si login/registro exigen el captcha de Cloudflare y con qué clave.
 * - access.global: el registro pide solo usuario y contraseña (sin email).
 */
export function fetchSiteFeatures() {
  return cached(
    'site:features',
    async () => {
      const message = await request('/site/game-structure', { auth: false })
      const features = message?.config?.features ?? {}

      return {
        turnstile: { ...DEFAULT_FEATURES.turnstile, ...features.turnstile },
        access: { ...DEFAULT_FEATURES.access, ...features.access },
      }
    },
    SITE_CONFIG_TTL,
  )
}

export { DEFAULT_FEATURES }
