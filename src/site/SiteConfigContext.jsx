import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'

import { peekCache } from '../api/cache'
import { getSiteBrand } from '../api/client'
import { fetchSiteConfig } from '../api/site'
import { rememberBranding } from './branding'

// Cada cuánto se vuelve a pedir la configuración (y al volver a la pestaña): un cambio
// en el backoffice (menú, idiomas, SEO…) llega sin que el jugador recargue la página.
const REVALIDATE_MS = 5 * 60 * 1000

const SiteConfigContext = createContext(null)

/* ---------- Colores de la marca: backoffice → tokens de index.css ---------- */

const colorsCacheKey = () => `site-colors:${getSiteBrand()}`

function writeColors(css) {
  let element = document.getElementById('site-colors')

  if (!css) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('style')
    element.id = 'site-colors'
    document.head.appendChild(element)
  }
  element.textContent = css
}

/**
 * Pone los colores de la última visita a este sitio antes de montar la app (main.jsx), para
 * que no se vean un instante los colores por defecto mientras llega la configuración.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function restoreSiteColors() {
  try {
    writeColors(window.localStorage.getItem(colorsCacheKey()) || '')
  } catch {
    // Sin localStorage: se aplican al llegar la configuración.
  }
}

/** Valor actual de un token de index.css (ya con los colores del backoffice aplicados). */
function tokenValue(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

// La app es oscura: manda el color de modo oscuro del backoffice (colors_dark.dark_*) y,
// si falta, el de modo claro (colors.*). Un valor que no es un color válido se ignora.
function siteColor(config, key) {
  const candidates = [config?.colors_dark?.[`dark_${key}`], config?.colors?.[key]]
  return candidates.map((value) => (typeof value === 'string' ? value.trim() : '')).find((value) => value && CSS.supports('color', value)) ?? ''
}

/**
 * Sustituye los tokens de color de index.css por los del sitio (los componentes solo usan
 * tokens, así que todo sigue al backoffice). Los tonos derivados (degradados, hovers,
 * superficies intermedias) se calculan a partir del color base con color-mix. Lo que el
 * backoffice no rellena conserva el valor de index.css.
 */
function applyColors(config) {
  const primary = siteColor(config, 'primary')
  const primaryLight = siteColor(config, 'primary_light')
  const background = siteColor(config, 'background')
  const surface = siteColor(config, 'surface')
  const border = siteColor(config, 'border')
  const text = siteColor(config, 'text')
  const muted = siteColor(config, 'text_muted')

  const vars = {}
  if (primary) {
    vars['velora-red'] = primary
    vars['casino-scarlet'] = primary
    vars['casino-crimson'] = primary
    vars['velora-crimson'] = `color-mix(in srgb, ${primary} 85%, black)`
    vars['velora-ruby'] = `color-mix(in srgb, ${primary} 72%, black)`
    vars['velora-red-light'] = primaryLight || `color-mix(in srgb, ${primary} 82%, white)`
  }
  if (background) {
    vars['velora-black'] = background
    vars['casino-black'] = background
  }
  if (surface) {
    vars['velora-card'] = surface
    vars['casino-card'] = surface
    vars['velora-charcoal'] = `color-mix(in srgb, ${surface} 94%, white)`
    vars['casino-surface'] = `color-mix(in srgb, ${surface} 92%, white)`
    vars['velora-obsidian'] = background ? `color-mix(in srgb, ${surface} 50%, ${background})` : surface
  }
  if (border) {
    vars['velora-border'] = border
    vars['velora-border-subtle'] = border
  }
  if (text) vars['velora-text'] = text
  if (muted) vars['velora-muted'] = muted

  const css = Object.entries(vars)
    .map(([name, value]) => `  --color-${name}: ${value};`)
    .join('\n')
  const rule = css ? `:root {\n${css}\n}` : ''
  writeColors(rule)
  try {
    if (rule) window.localStorage.setItem(colorsCacheKey(), rule)
    else window.localStorage.removeItem(colorsCacheKey())
  } catch {
    // Sin localStorage no se recuerdan para la próxima visita.
  }

  // Color de la barra del navegador en el móvil.
  setMeta('name', 'theme-color', tokenValue('--color-velora-black'))
}

/* ---------- SEO y PWA: solo se aplica lo que el backoffice rellena ---------- */

function setMeta(attribute, key, content) {
  if (!content) return
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function setLink(rel, href) {
  if (!href) return
  let element = document.head.querySelector(`link[rel="${rel}"]`)
  if (!element) {
    element = document.createElement('link')
    element.rel = rel
    document.head.appendChild(element)
  }
  element.removeAttribute('type')
  element.href = href
}

function applySeo(seo, siteName) {
  // Sin título SEO en el backoffice, la pestaña lleva el nombre del sitio.
  const title = seo?.title || siteName
  if (title) {
    document.title = title
    setMeta('property', 'og:title', title)
  }
  if (!seo) return
  setMeta('name', 'description', seo.description)
  setMeta('name', 'keywords', seo.keywords)
  setMeta('property', 'og:image', seo.og_image)
  setLink('icon', seo.favicon)
}

function applyPwa(pwa, appName) {
  const existing = document.getElementById('pwa-manifest')

  if (!pwa?.enabled) {
    existing?.remove()
    return
  }

  const manifest = {
    name: appName,
    short_name: pwa.short_name || appName,
    theme_color: pwa.theme_color || tokenValue('--color-velora-black'),
    background_color: pwa.background_color || tokenValue('--color-velora-black'),
    display: 'standalone',
    start_url: window.location.pathname || '/',
    icons: [
      pwa.icon_192 && { src: pwa.icon_192, sizes: '192x192', type: 'image/png' },
      pwa.icon_512 && { src: pwa.icon_512, sizes: '512x512', type: 'image/png' },
    ].filter(Boolean),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }))

  if (existing) {
    URL.revokeObjectURL(existing.href)
    existing.href = url
  } else {
    const link = document.createElement('link')
    link.id = 'pwa-manifest'
    link.rel = 'manifest'
    link.href = url
    document.head.appendChild(link)
  }
}

/* ---------- Sitio no disponible ---------- */

// Sin traducciones: este aviso puede salir antes de saber el idioma del sitio.
const UNAVAILABLE = {
  not_found: { title: 'Sitio no encontrado', text: 'Este sitio no existe o no está disponible.' },
  disabled: { title: 'Sitio desactivado', text: 'Este sitio está temporalmente fuera de servicio.' },
}

function SiteUnavailable({ reason, onRetry }) {
  const copy = UNAVAILABLE[reason] ?? UNAVAILABLE.disabled

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-velora-black px-6 text-center">
      <img src="/logoBetVelora.png" alt="Velora Casino" className="w-40" />
      <div>
        <h1 className="text-2xl font-black uppercase tracking-wide text-velora-text">{copy.title}</h1>
        <p className="mt-2 text-sm text-velora-muted">{copy.text}</p>
      </div>
      <button type="button" onClick={onRetry} className="account-btn-secondary">
        Reintentar
      </button>
    </main>
  )
}

/* ---------- Proveedor ---------- */

/**
 * Configuración del sitio para toda la app. Si la API no responde se sigue con los
 * valores por defecto (el lobby funciona igual); solo un 403/404 del sitio bloquea.
 */
export function SiteConfigProvider({ children }) {
  const [state, setState] = useState(() => {
    const cachedConfig = peekCache('site:config')
    return { config: cachedConfig, status: cachedConfig ? 'ready' : 'loading', unavailable: null }
  })

  const load = useCallback((force) => {
    fetchSiteConfig({ force })
      .then((config) => setState({ config, status: 'ready', unavailable: null }))
      .catch((error) => {
        if (error?.status === 404 || error?.status === 403) {
          setState((current) => ({
            ...current,
            status: 'unavailable',
            unavailable: error.status === 404 ? 'not_found' : 'disabled',
          }))
          return
        }
        // Fallo de red puntual: se conserva la última configuración buena (o los valores por defecto).
        setState((current) => ({ ...current, status: current.config ? 'ready' : 'error' }))
      })
  }, [])

  useEffect(() => {
    load(false)

    const revalidate = () => {
      if (document.visibilityState === 'visible') load(true)
    }
    const interval = window.setInterval(revalidate, REVALIDATE_MS)
    document.addEventListener('visibilitychange', revalidate)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [load])

  const config = state.config
  const appName = config?.seo?.title || config?.branding?.site_name || document.title

  useEffect(() => {
    applySeo(config?.seo, config?.branding?.site_name)
  }, [config?.seo, config?.branding?.site_name])

  // Antes de pintar: los componentes nunca se ven con otros colores que los del sitio.
  useLayoutEffect(() => {
    if (!config) return
    applyColors(config)
    rememberBranding(config.branding)
  }, [config])

  useEffect(() => {
    applyPwa(config?.pwa, appName)
  }, [config?.pwa, appName])

  const value = useMemo(
    () => ({ config: config ?? null, status: state.status, reload: () => load(true) }),
    [config, state.status, load],
  )

  if (state.status === 'unavailable') {
    return <SiteUnavailable reason={state.unavailable} onRetry={() => load(true)} />
  }

  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>
}

/** { config, status: 'loading' | 'ready' | 'error', reload }. config = null hasta que llega. */
// eslint-disable-next-line react-refresh/only-export-components
export function useSiteConfig() {
  return useContext(SiteConfigContext) ?? { config: null, status: 'loading', reload: () => {} }
}
