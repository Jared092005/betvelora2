import { Link, useLocation, useSearchParams } from 'react-router-dom'

import { sidebarNav } from '../../config/navigation'
import { useBrands } from '../../hooks/useBrands'
import { useLanguage } from '../../i18n/LanguageContext'
import { useSiteNavigation } from '../../site/navigation'

const itemClass = (active) =>
  [
    'group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all',
    active
      ? 'bg-gradient-to-r from-velora-red to-velora-ruby font-semibold text-velora-text shadow-glow-sm'
      : 'font-medium text-zinc-300 hover:bg-velora-charcoal hover:text-velora-text',
  ].join(' ')

const iconClass = (active) =>
  active ? 'text-velora-text' : 'text-velora-muted transition-colors group-hover:text-velora-red'

function CasinoSidebar({ brands: providedBrands }) {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const activeFilter = searchParams.get('filter') || 'all'
  const activeBrand = searchParams.get('brand') || ''
  const hasBrandsProp = Array.isArray(providedBrands)
  const { brands: fetchedBrands } = useBrands('casino', { enabled: !hasBrandsProp })
  const brands = hasBrandsProp ? providedBrands : fetchedBrands
  const { isItemAvailable } = useSiteNavigation()
  // Solo las secciones y tipos de juego que el sitio tiene activos (p. ej. sin SLOT no hay Slots).
  const items = sidebarNav.filter(isItemAvailable).map((item) =>
    item.label === 'Lobby' ? { ...item, to: '/casino' } : item,
  )

  const providerLink = (brandId) => {
    const params = new URLSearchParams()
    const localFilter = activeFilter === 'favorites' || activeFilter === 'my'
    if (activeFilter && activeFilter !== 'all' && !(brandId && localFilter)) {
      params.set('filter', activeFilter)
    }
    if (brandId) params.set('brand', String(brandId))
    const query = params.toString()
    return query ? `/casino?${query}` : '/casino'
  }

  return (
    <aside
      className="hidden w-60 shrink-0 border-r border-white/[0.08] bg-velora-obsidian p-4 lg:sticky lg:top-16 lg:block lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto xl:w-64"
      data-purpose="casino-sidebar"
    >
      <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.2em] text-velora-muted">{t('Casino')}</p>

      <nav className="space-y-1">
        {items.map((item) => {
          const target = new URL(item.to, 'http://velora.local')
          const targetFilter = target.searchParams.get('filter') || 'all'
          const active =
            pathname === target.pathname &&
            (item.label === 'Lobby' ? !activeBrand && activeFilter === 'all' : targetFilter === activeFilter && !activeBrand)

          return (
            <Link key={item.label} to={item.to} className={itemClass(active)}>
              <span className="flex items-center gap-3">
                <i className={`${item.icon} ${iconClass(active)}`} aria-hidden="true" />
                <span>{t(item.label)}</span>
              </span>

              {item.tag && (
                <span className="rounded border border-velora-red/20 bg-velora-red/10 px-1.5 py-0.5 text-[10px] font-semibold text-velora-red-light">
                  {item.tag}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="mt-8 border-t border-white/10 pt-6" data-purpose="provider-menu">
        <div className="mb-2 flex items-center justify-between px-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-velora-muted">{t('By Provider')}</span>
          <span className="text-[10px] font-semibold text-zinc-500">{brands.length}</span>
        </div>

        <Link
          to={providerLink()}
          className={
            activeBrand
              ? 'mb-3 flex w-full items-center justify-between rounded-xl border border-transparent px-3.5 py-2 text-xs font-medium text-zinc-300 transition-all hover:bg-white/5 hover:text-velora-text'
              : 'mb-3 flex w-full items-center justify-between rounded-xl border border-velora-red/40 bg-gradient-to-r from-velora-red/20 to-transparent px-3.5 py-2 text-xs font-medium text-velora-text shadow-inner'
          }
        >
          <span className="flex items-center gap-2">
            <i className="fa-solid fa-cubes text-velora-red" aria-hidden="true" />
            {t('All providers')}
          </span>
          {!activeBrand && <i className="fa-solid fa-check text-[10px] text-velora-red-light" aria-hidden="true" />}
        </Link>

        <div className="max-h-64 space-y-1 overflow-y-auto overscroll-contain pr-1 text-xs font-semibold text-velora-muted">
          {brands.map((brand) => {
            const active = String(brand.id) === activeBrand

            return (
              <Link
                key={brand.id}
                to={providerLink(brand.id)}
                className={
                  active
                    ? 'group flex w-full items-center justify-between rounded-lg bg-white/[0.06] px-3 py-2 text-velora-text transition-all'
                    : 'group flex w-full items-center justify-between rounded-lg px-3 py-2 transition-all hover:bg-white/5 hover:text-velora-text'
                }
              >
                <span className="flex items-center gap-2.5 tracking-wide">
                  <span
                    className={
                      active
                        ? 'h-2 w-2 rounded-full bg-velora-red'
                        : 'h-2 w-2 rounded-full bg-slate-600 transition-colors group-hover:bg-velora-red'
                    }
                  />
                  {brand.name}
                </span>
                {active && <i className="fa-solid fa-check text-[10px] text-velora-red-light" aria-hidden="true" />}
              </Link>
            )
          })}
        </div>
      </div>
    </aside>
  )
}

export default CasinoSidebar
