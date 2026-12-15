import { useMemo } from 'react'

import { useSiteConfig } from './SiteConfigContext'

// Menú del jugador configurado en el backoffice (config.menu = { order, hidden, home }),
// con las mismas reglas que el frontend oficial (frontend/src/site/menu.js):
// - una entrada solo existe si su sección está activa en `config.structure`
//   (apuestas: si el servicio `config.services.sportsbook_iframe` está activo);
// - `order` reordena, `hidden` oculta y `home` elige qué abre "/".
// Sin configuración (cargando o error) se usa el menú por defecto, completo.

export const MENU_KEYS = ['home', 'casino', 'live', 'poker', 'virtual', 'betting', 'bonus']

/** Sección de `structure` que activa cada entrada (sin sección = siempre visible). */
export const MENU_SECTIONS = {
  casino: 'casino',
  live: 'casino_live',
  crash: 'crash',
  poker: 'poker',
  virtual: 'virtual',
  scratch: 'scratch',
  betting: 'betting',
}

/** Rutas de esta app. */
export const MENU_ROUTES = {
  home: '/',
  casino: '/casino',
  live: '/casino-live',
  crash: '/crash-games',
  poker: '/poker',
  virtual: '/virtual',
  betting: '/betting',
  bonus: '/promotions',
}

/** Dirección del lobby cuando "/" abre otra sección marcada como inicio. */
export const HOME_ALT_ROUTE = '/home'

export function normalizeMenu(raw) {
  const menu = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const order = []

  ;(Array.isArray(menu.order) ? menu.order : []).forEach((key) => {
    if (MENU_KEYS.includes(key) && !order.includes(key)) order.push(key)
  })
  MENU_KEYS.forEach((key) => {
    if (!order.includes(key)) order.push(key)
  })

  const home = MENU_KEYS.includes(menu.home) ? menu.home : 'home'
  const hidden = (Array.isArray(menu.hidden) ? menu.hidden : []).filter((key) => MENU_KEYS.includes(key) && key !== home)

  return { order, hidden, home }
}

/** Servicio de apuestas deportivas: { active, gameId } o null si el sitio no lo tiene. */
export function sportsbookService(config) {
  const service = config?.services?.sportsbook_iframe
  return service && typeof service === 'object' ? service : null
}

/**
 * - isSectionActive(section): si una sección del lobby está activa en el sitio.
 *   Apuestas depende del servicio, no de `structure`, y no se muestra hasta conocerlo.
 * - isSectionTypeActive(section, type): además, que la sección incluya ese tipo de juego
 *   (p. ej. 'casino' + 'SLOT'); si el sitio no detalla los tipos, basta con la sección.
 * - isItemAvailable(item): para enlaces y filtros con `section` (y opcional `gameType`);
 *   un elemento sin `section` siempre está disponible.
 * - visibleKeys: entradas del menú principal, en el orden del backoffice.
 * - openingRoute: ruta que debe abrir "/" (null = el lobby).
 * - ready: si ya se conoce la configuración (o falló y se usan los valores por defecto).
 * - homeRoute: dirección del lobby ("/" o "/home" si "/" abre otra sección).
 */
export function useSiteNavigation() {
  const { config, status } = useSiteConfig()
  // false mientras llega la configuración (sin copia previa): aún no se sabe qué secciones hay.
  const ready = Boolean(config) || status !== 'loading'

  return useMemo(() => {
    const structure = config?.structure && typeof config.structure === 'object' ? config.structure : null
    const bettingActive = Boolean(sportsbookService(config)?.active)
    const isSectionActive = (section) => {
      if (section === MENU_SECTIONS.betting) return bettingActive
      return !section || !structure || section in structure
    }
    const isSectionTypeActive = (section, type) => {
      if (!isSectionActive(section)) return false
      const types = structure?.[section]?.types
      return !Array.isArray(types) || types.includes(type)
    }
    const isItemAvailable = (item) =>
      !item?.section || (item.gameType ? isSectionTypeActive(item.section, item.gameType) : isSectionActive(item.section))
    const isKeyActive = (key) => isSectionActive(MENU_SECTIONS[key])
    const menu = normalizeMenu(config?.menu)

    // "crash" no es una entrada del menú del backoffice: va justo después de "live".
    const order = []
    menu.order.forEach((key) => {
      order.push(key)
      if (key === 'live') order.push('crash')
    })
    if (!order.includes('crash')) order.push('crash')

    const visibleKeys = order.filter((key) => MENU_ROUTES[key] && isKeyActive(key) && !menu.hidden.includes(key))

    const openingRoute =
      menu.home !== 'home' && menu.home !== 'bonus' && isKeyActive(menu.home) && MENU_ROUTES[menu.home]
        ? MENU_ROUTES[menu.home]
        : null

    return {
      isSectionActive,
      isSectionTypeActive,
      isItemAvailable,
      visibleKeys,
      openingRoute,
      homeRoute: openingRoute ? HOME_ALT_ROUTE : '/',
      ready,
    }
  }, [config, ready])
}
