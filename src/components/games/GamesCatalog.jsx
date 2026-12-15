import { useLanguage } from '../../i18n/LanguageContext'
import GamesSkeleton from '../skeletons/GamesSkeleton'
import GameTile from './GameTile'

function GamesCatalog({
  games = [],
  live = false,
  aspect = 'aspect-[4/3]',
  favoriteSide = 'right',
  className = 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5',
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No results found',
  emptyMessage,
  emptyAction = null,
}) {
  const { t } = useLanguage()

  if (loading && games.length === 0) {
    return <GamesSkeleton count={8} aspect={aspect} className={className} />
  }

  if (error && games.length === 0) {
    return (
      <div className="glass-panel flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
        <i className="fa-solid fa-triangle-exclamation text-3xl text-velora-red" aria-hidden="true" />
        <h3 className="text-lg font-bold text-velora-text">{t('Could not load games')}</h3>
        <p className="max-w-sm text-sm text-velora-muted">
          {error.message || t('Check your connection and try again.')}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="account-btn-primary mt-2"
          >
            <i className="fa-solid fa-rotate-right text-xs" aria-hidden="true" />
            {t('Try again')}
          </button>
        )}
      </div>
    )
  }

  if (games.length === 0) {
    return (
      <div className="glass-panel flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
        <i className="fa-solid fa-magnifying-glass text-3xl text-velora-red" aria-hidden="true" />
        <h3 className="text-lg font-bold text-velora-text">{t(emptyTitle)}</h3>
        <p className="max-w-sm text-sm text-velora-muted">
          {emptyMessage ? t(emptyMessage) : t('Try another name, category or provider.')}
        </p>
        {emptyAction}
      </div>
    )
  }

  return (
    <div className={className}>
      {games.map((game, index) => (
        <GameTile
          key={game.id ?? `${game.name}-${index}`}
          game={game}
          live={game.live ?? live}
          aspect={aspect}
          favoriteSide={favoriteSide}
        />
      ))}
    </div>
  )
}

export default GamesCatalog
