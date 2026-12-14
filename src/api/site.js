import { cached, clearCacheByPrefix } from './cache'
import { request } from './client'

const SITE_CONFIG_TTL = 5 * 60 * 1000

const DEFAULT_FEATURES = {
  turnstile: { enabled: false, site_key: '', on_login: true, on_register: true },
  access: { private_site: false, global: false },
}

/**
 * Configuración del sitio hecha en el backoffice (GET /site/game-structure → config):
 * menú, secciones activas (`structure`), idiomas, SEO, PWA, acceso, métodos de pago…
 * `force` ignora la caché (revalidación periódica).
 */
export function fetchSiteConfig({ force = false } = {}) {
  if (force) clearCacheByPrefix('site:config')

  return cached(
    'site:config',
    async () => {
      const message = await request('/site/game-structure', { auth: false })
      return message?.config && typeof message.config === 'object' ? message.config : {}
    },
    SITE_CONFIG_TTL,
  )
}

/** Normaliza config.features con valores por defecto. */
export function siteFeatures(config) {
  const features = config?.features ?? {}

  return {
    turnstile: { ...DEFAULT_FEATURES.turnstile, ...features.turnstile },
    access: { ...DEFAULT_FEATURES.access, ...features.access },
  }
}

/**
 * Opciones de acceso del sitio:
 * - turnstile: si login/registro exigen el captcha de Cloudflare y con qué clave.
 * - access.global: el registro pide solo usuario y contraseña (sin email).
 * - access.private_site: hay que iniciar sesión para ver el lobby.
 */
export async function fetchSiteFeatures() {
  return siteFeatures(await fetchSiteConfig())
}

export { DEFAULT_FEATURES }

/**
 * Textos del jugador editados en el backoffice (Traducciones) para un idioma base
 * ('es', 'en'…): { 'Texto en inglés': 'texto que se muestra' }. {} si no hay.
 */
export function fetchSiteTranslations(lang) {
  return cached(
    `site:translations:${lang}`,
    async () => {
      const message = await request('/site/translations', { auth: false, params: { lang } })
      return message && typeof message === 'object' && !Array.isArray(message) ? message : {}
    },
    SITE_CONFIG_TTL,
  )
}

/**
 * Moneda del sitio, para mostrar importes a quien no tiene sesión (sin perfil no
 * hay moneda del jugador). GET /site → Settings.locale.currency: `default` si lo
 * trae, si no la primera de `allowed`. '' si no se puede saber.
 */
export function fetchSiteCurrency() {
  return cached(
    'site:currency',
    async () => {
      const message = await request('/site', { auth: false })
      const currency = message?.Settings?.locale?.currency ?? {}
      const allowed = Array.isArray(currency.allowed) ? currency.allowed : []
      return String(currency.default ?? allowed[0] ?? '')
    },
    SITE_CONFIG_TTL,
  )
}
