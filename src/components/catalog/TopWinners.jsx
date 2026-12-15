import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'

// Portada del juego; si no llega o falla, sus iniciales (nunca un icono de imagen rota).
function WinnerThumb({ image, game }) {
  const [failed, setFailed] = useState(false)

  if (!image || failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br from-[#1b1b24] to-velora-obsidian text-[11px] font-black text-velora-text/40"
      >
        {game?.slice(0, 2).toUpperCase()}
      </span>
    )
  }

  return (
    <img
      src={image}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-9 w-9 shrink-0 rounded-lg border border-white/10 object-cover transition-transform group-hover:scale-105"
    />
  )
}

function TopWinners({ items = [], loading = false }) {
  const { t } = useLanguage()
  const scrollRef = useRef(null)
  const [paused, setPaused] = useState(false)

  const scrollPage = (direction) => {
    const element = scrollRef.current
    if (!element) return

    const atStart = element.scrollLeft <= 8
    const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 8

    if (direction === 'next') {
      if (atEnd) element.scrollTo({ left: 0, behavior: 'smooth' })
      else element.scrollBy({ left: element.clientWidth, behavior: 'smooth' })
    } else if (atStart) {
      element.scrollTo({ left: element.scrollWidth, behavior: 'smooth' })
    } else {
      element.scrollBy({ left: -element.clientWidth, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (paused || items.length === 0) return undefined

    const interval = setInterval(() => {
      const element = scrollRef.current
      if (!element) return

      const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 8
      if (atEnd) element.scrollTo({ left: 0, behavior: 'smooth' })
      else element.scrollBy({ left: element.clientWidth, behavior: 'smooth' })
    }, 4000)

    return () => clearInterval(interval)
  }, [paused, items.length])

  if (items.length === 0 && !loading) return null

  return (
    <section
      className="mb-10"
      data-purpose="top-winners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <h2 className="text-lg font-black tracking-tight text-velora-text md:text-2xl">{t('Top Winners of the Month')}</h2>
          <span className="inline-flex items-center rounded-full border border-velora-red/30 bg-velora-red/20 px-2 py-0.5 text-[10px] font-bold text-velora-red">
            <span className="mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-velora-red" />
            {t('LIVE')}
          </span>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => scrollPage('prev')}
            aria-label="Ganadores anteriores"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-velora-muted transition hover:border-velora-red/50 hover:text-velora-text"
          >
            <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollPage('next')}
            aria-label="Siguientes ganadores"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-velora-muted transition hover:border-velora-red/50 hover:text-velora-text"
          >
            <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="-mt-2 mb-4 text-xs text-velora-muted">{t('Latest big wins distributed to lucky players')}</p>

      <div className="relative">
        <div
          ref={scrollRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2"
        >
          {items.length > 0 ? items.map((winner) => (
          <div
            key={winner.key}
            className="group w-[85%] shrink-0 snap-start cursor-pointer rounded-2xl border border-white/[0.08] bg-velora-card p-4 shadow-lg transition-all duration-200 hover:border-velora-red/40 hover:shadow-velora-ruby/10 sm:w-[48%] lg:w-[32%] xl:w-[23.5%]"
          >
            <div className="mb-2 flex items-center justify-between text-xs text-velora-muted">
              <span className="flex items-center space-x-1.5">
                <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                {/* Siempre enmascarado (utils/winners.js → maskPlayerId): nunca el ID completo. */}
                <span className="font-medium text-zinc-300">{winner.player}</span>
              </span>
              <span className="text-[11px] text-velora-muted">{winner.time}</span>
            </div>

            <div className="mb-3 text-lg font-black tracking-tight text-velora-text">{winner.amount}</div>

            <div className="flex items-center space-x-3 border-t border-white/[0.05] pt-2">
              <WinnerThumb image={winner.image} game={winner.game} />
              <div>
                <div className="text-xs font-bold text-velora-text transition-colors group-hover:text-velora-red-light">{winner.game}</div>
                <div className="text-[11px] text-velora-muted">{winner.provider}</div>
              </div>
            </div>
          </div>
          )) : Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="w-[85%] shrink-0 snap-start animate-pulse rounded-2xl border border-white/[0.08] bg-velora-card p-4 shadow-lg sm:w-[48%] lg:w-[32%] xl:w-[23.5%]"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="h-3 w-16 rounded bg-white/[0.07]" />
                <div className="h-3 w-14 rounded bg-white/[0.05]" />
              </div>
              <div className="mb-3 h-6 w-28 rounded bg-white/[0.07]" />
              <div className="flex items-center space-x-3 border-t border-white/[0.05] pt-2">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-white/[0.07]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-3/4 rounded bg-white/[0.07]" />
                  <div className="h-2.5 w-1/2 rounded bg-white/[0.05]" />
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}

export default TopWinners
