import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useLanguage } from '../../i18n/LanguageContext'
import { useLibrary } from '../../library/LibraryContext'

function GameTile({ game, live = false, aspect = 'aspect-[4/3]', favoriteSide = 'right', from }) {
  const { t } = useLanguage()
  const [imageFailed, setImageFailed] = useState(false)
  const [loadedImage, setLoadedImage] = useState(null)
  const { isFavorite, toggleFavorite, favoritesReady } = useLibrary()
  const location = useLocation()
  const resolvedFavoriteSide = live && favoriteSide === 'right' ? 'left' : favoriteSide
  const returnTo = from || location.state?.from || `${location.pathname}${location.search}`
  const favorite = isFavorite(game.id)
  const gamePath = game.id ? `/games/${game.id}` : '/casino'

  return (
    <div
      className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-velora-card transition-all duration-300 hover:-translate-y-1 hover:border-velora-red/50 hover:shadow-xl hover:shadow-velora-ruby/10 active:scale-90 active:duration-100 lg:active:scale-100"
      data-purpose="game-card"
    >
      <Link
        to={gamePath}
        state={{ from: returnTo, game }}
        aria-label={`${t('View game')} ${game.name}`}
        className="absolute inset-0 z-[5] lg:hidden"
      />

      <div className={`relative ${aspect} overflow-hidden rounded-2xl border border-white/[0.08] bg-[#181a20] shadow-md transition-all duration-300 group-hover:border-velora-red/40 group-hover:shadow-[0_8px_20px_rgba(0,0,0,0.8)]`}>
        
        {game.image && !imageFailed ? (
          <>
            {loadedImage !== game.image && (
              <div
                className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#24242e] via-[#181a20] to-velora-card"
                aria-hidden="true"
              />
            )}
            <img
              src={game.image}
              alt={game.name}
              loading="lazy"
              onLoad={() => setLoadedImage(game.image)}
              onError={() => setImageFailed(true)}
              className={`h-full w-full object-cover transition-[opacity,scale] duration-500 group-hover:scale-105 ${
                loadedImage === game.image ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1b1b24] to-velora-obsidian text-2xl font-black text-velora-text/20">
            {game.name?.slice(0, 2).toUpperCase()}
          </div>
        )}
        <Link
          to={gamePath}
          state={{ from: returnTo, game }}
          aria-label={`${t('View game')} ${game.name}`}
          className="absolute inset-0 z-0"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-velora-card via-transparent to-transparent opacity-80" />

        <div className="game-card-overlay pointer-events-none absolute inset-0 z-10 hidden flex-col items-center justify-center gap-2 bg-black/60 p-3 opacity-0 transition-all duration-300 group-hover:pointer-events-auto group-hover:opacity-100 group-has-[a:focus-visible]:pointer-events-auto group-has-[a:focus-visible]:opacity-100 lg:flex">
          <Link
            to={gamePath}
            state={{ from: returnTo, game }}
            className="translate-y-2 cursor-pointer rounded-full bg-velora-red px-5 py-2 text-xs font-bold uppercase tracking-wider text-velora-text shadow-lg shadow-velora-ruby/20 transition-all hover:bg-velora-ruby group-hover:translate-y-0 group-has-[a:focus-visible]:translate-y-0"
          >
            {t('Play Now')}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(game)}
          disabled={!favoritesReady}
          aria-label={favorite ? `Quitar ${game.name} de favoritos` : `Añadir ${game.name} a favoritos`}
          // "mixed" mientras llegan los favoritos de la cuenta: no se sabe aún si lo es.
          aria-pressed={favoritesReady ? favorite : 'mixed'}
          aria-busy={!favoritesReady || undefined}
          className={[
            'absolute top-2.5 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border bg-black/60 transition disabled:cursor-wait disabled:opacity-50',
            resolvedFavoriteSide === 'left' ? 'left-2.5' : 'right-2.5',
            favorite
              ? 'border-velora-red/50 text-velora-red'
              : 'border-white/20 text-velora-muted hover:border-velora-red/50 hover:text-velora-red',
          ].join(' ')}
        >
          <i className={`${favorite ? 'fa-solid' : 'fa-regular'} fa-heart text-xs`} aria-hidden="true" />
        </button>

        {live && (
          <span className="absolute right-2.5 top-2.5 z-20 flex items-center space-x-1 rounded-full bg-velora-red px-2 py-0.5 text-[10px] font-bold text-velora-text shadow-md shadow-velora-ruby/30">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            <span>LIVE</span>
          </span>
        )}
      </div>

      <div className="p-3">
        <h3 className="truncate text-sm font-semibold text-velora-text transition-colors group-hover:text-velora-red-light">{game.name}</h3>
        <p className="mt-0.5 text-[11px] text-velora-muted">{game.provider}</p>
      </div>
    </div>
  )
}

export default GameTile
