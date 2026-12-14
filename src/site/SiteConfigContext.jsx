import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { peekCache } from '../api/cache'
import { fetchSiteConfig } from '../api/site'

// Cada cuánto se vuelve a pedir la configuración (y al volver a la pestaña): un cambio
// en el backoffice (menú, idiomas, SEO…) llega sin que el jugador recargue la página.
const REVALIDATE_MS = 5 * 60 * 1000

const SiteConfigContext = createContext(null)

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

function applySeo(seo) {
  if (!seo) return
  if (seo.title) {
    document.title = seo.title
    setMeta('property', 'og:title', seo.title)
  }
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
    theme_color: pwa.theme_color || '#070709',
    background_color: pwa.background_color || '#070709',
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
        <h1 className="text-2xl font-black uppercase tracking-wide text-white">{copy.title}</h1>
        <p className="mt-2 text-sm text-zinc-400">{copy.text}</p>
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
    applySeo(config?.seo)
  }, [config?.seo])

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
