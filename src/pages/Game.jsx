import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'
import { loginPathFor } from '../auth/redirect'
import GamePlayer from '../components/games/GamePlayer'
import GameSection from '../components/home/GameSection'
import LoadingSpinner from '../components/spinners/LoadingSpinner'
import { useToast } from '../components/ui/ToastContext'
import { useGame } from '../hooks/useGame'
import { useBalance, useProfileRefresh } from '../hooks/useBalance'
import { useGames } from '../hooks/useGames'
import { useLanguage } from '../i18n/LanguageContext'
import { useLibrary } from '../library/LibraryContext'

// Mientras se está en la pantalla de juego el saldo cambia con cada jugada:
// se refresca más a menudo que en el resto de la app (mismo criterio que frontend/).
const GAME_BALANCE_REFRESH_MS = 20 * 1000

function BalancePill({ t, className = '' }) {
  const { isAuthenticated } = useAuth()
  const balance = useBalance()
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Link
        to={loginPathFor(location)}
        className={`whitespace-nowrap rounded-full bg-gradient-to-r from-[#d91528] to-[#b30e1f] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-md shadow-red-950/60 transition duration-200 hover:brightness-110 sm:text-xs ${className}`}
      >
        {t('Login')}
      </Link>
    )
  }

  return (
    <div
      className={`flex items-center rounded-full border border-white/10 bg-[#101015] py-1 pl-2.5 pr-1 shadow-inner sm:pl-3.5 ${className}`}
    >
      <div className="mr-2 flex items-center space-x-1.5 sm:mr-3 sm:space-x-2">
        <i className="fa-solid fa-wallet text-xs text-zinc-300" aria-hidden="true" />
        <span
          className={`whitespace-nowrap text-[11px] font-bold tracking-wide sm:text-xs ${balance.isEmpty ? 'text-red-300' : 'text-white'}`}
          aria-live="polite"
        >
          {balance.format(balance.total)}
        </span>
      </div>
      <Link
        to="/account/deposit"
        className="flex cursor-pointer items-center space-x-1 rounded-full bg-gradient-to-r from-[#d91528] to-[#b30e1f] px-2.5 py-1 text-[11px] font-bold text-white shadow-md shadow-red-950/60 transition-all duration-200 hover:brightness-110 sm:px-3 sm:text-xs"
      >
        <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
        <span>{t('Deposit')}</span>
      </Link>
    </div>
  )
}

function Game() {
  const { id } = useParams()
  const location = useLocation()
  const { t } = useLanguage()
  const { isFavorite, toggleFavorite, addRecent } = useLibrary()
  const toast = useToast()
  const balance = useBalance()
  // Cambiarlo remonta el reproductor: es la forma de recargar un iframe de otro dominio.
  const [reloadCount, setReloadCount] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const recordedGameRef = useRef(null)
  const warnedEmptyRef = useRef(false)

  useProfileRefresh({ intervalMs: GAME_BALANCE_REFRESH_MS })
  const backTo = location.state?.from || '/casino'
  const previewGame = location.state?.game ?? null
  const [isFullscreen, setIsFullscreen] = useState(false)
  const playerRef = useRef(null)
  const { game: fetchedGame, loading, error, reload } = useGame(id)
  const game = fetchedGame ?? previewGame
  const favorite = game ? isFavorite(game.id) : false
  const {
    games: providerGames,
    loading: relatedLoading,
    error: relatedError,
    reload: reloadRelated,
  } = useGames({
    brandId: game?.providerId,
    perPage: 31,
    enabled: Boolean(game?.providerId),
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  // "Mis juegos": se apunta cuando el juego se abre de verdad, no al tocar la tarjeta.
  useEffect(() => {
    if (!fetchedGame?.id || fetchedGame.currencySupported === false) return
    if (recordedGameRef.current === fetchedGame.id) return

    recordedGameRef.current = fetchedGame.id
    addRecent(fetchedGame)
  }, [fetchedGame, addRecent])

  // Sin saldo: se avisa una sola vez; el saldo en rojo queda como recordatorio.
  useEffect(() => {
    if (!balance.isEmpty || warnedEmptyRef.current) return

    warnedEmptyRef.current = true
    toast.info({
      title: t('No balance'),
      message: t('You have run out of funds. Add money to keep playing.'),
      closeLabel: t('Close'),
    })
  }, [balance.isEmpty, toast, t])

  const reloadGame = () => {
    setHelpOpen(false)
    setReloadCount((count) => count + 1)
  }

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = async () => {
    if (!playerRef.current) return

    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await playerRef.current.requestFullscreen?.()
    }
  }

  if (loading && !game) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-casino-pattern px-6 text-center text-white">
        <LoadingSpinner label={t('Loading...')} />
      </div>
    )
  }

  if (!game) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-casino-pattern px-6 text-center text-white">
        <i className="fa-solid fa-gamepad text-4xl text-zinc-600" aria-hidden="true" />
        <h1 className="text-2xl font-bold">{t('Game not found')}</h1>
        {error?.message && <p className="max-w-md text-sm text-zinc-400">{error.message}</p>}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reload} className="account-btn-secondary">
            {t('Try again')}
          </button>
          <Link to={backTo} className="account-btn-primary">
            {t('Back')}
          </Link>
        </div>
      </div>
    )
  }

  const relatedGames = providerGames
    .filter((item) => item.id !== game.id)
    .slice(0, 30)

  return (
    <div className="min-h-screen bg-casino-pattern text-white">
      <header className="flex items-center justify-between gap-4 px-4 py-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={backTo}
            aria-label={t('Back')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            <i className="fa-solid fa-arrow-left text-sm" aria-hidden="true" />
          </Link>
          <div className="hidden min-w-0 lg:block">
            <h1 className="truncate text-sm font-bold text-white">{game.name}</h1>
            <p className="truncate text-xs text-zinc-500">{game.provider}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(game)}
            aria-label={t('Favorite')}
            aria-pressed={favorite}
            className={
              favorite
                ? 'flex h-10 w-10 items-center justify-center rounded-full border border-red-500/50 bg-red-950/30 text-red-500 cursor-pointer'
                : 'flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white cursor-pointer'
            }
          >
            <i className={`${favorite ? 'fa-solid' : 'fa-regular'} fa-heart text-sm`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? t('Exit fullscreen') : t('Fullscreen')}
            className="flex h-10 w-10 items-center justify-center rounded-full cursor-pointer border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white"
          >
            <i className={`fa-solid ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-sm`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen((open) => !open)}
            aria-label={t('Trouble loading the game?')}
            title={t('Trouble loading the game?')}
            aria-expanded={helpOpen}
            aria-controls="game-help"
            className={`hidden h-10 w-10 items-center justify-center rounded-full cursor-pointer border transition hover:text-white lg:flex ${
              helpOpen ? 'border-red-500/50 bg-red-950/30 text-red-400' : 'border-white/10 bg-white/[0.04] text-zinc-300'
            }`}
          >
            <i className="fa-regular fa-circle-question text-sm" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('Share')}
            className="hidden h-10 w-10 items-center justify-center rounded-full cursor-pointer border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white lg:flex"
          >
            <i className="fa-solid fa-share-nodes text-sm" aria-hidden="true" />
          </button>

          <BalancePill t={t} className="ml-1 max-[349px]:hidden" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 lg:px-8">
        <section
          ref={playerRef}
          className={`relative mx-auto flex min-h-[420px] w-full items-center justify-center overflow-hidden bg-black sm:min-h-[480px] lg:min-h-[520px] xl:min-h-[640px] ${
            isFullscreen ? 'rounded-none border-0' : 'rounded-2xl border border-white/10'
          }`}
        >
          <GamePlayer
            key={`${id}-${reloadCount}`}
            game={fetchedGame}
            preview={previewGame}
            fetching={loading}
            fetchError={error}
            onRetryFetch={reload}
            onReload={reloadGame}
            backTo={backTo}
          />

          {isFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={t('Exit fullscreen')}
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm"
            >
              <i className="fa-solid fa-compress text-sm" aria-hidden="true" />
            </button>
          )}
        </section>

        {helpOpen && (
          <div
            id="game-help"
            role="group"
            aria-label={t('Trouble loading the game?')}
            className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#121318] px-4 py-3"
          >
            <span className="mr-auto text-sm font-semibold text-zinc-200">{t('Trouble loading the game?')}</span>
            <button type="button" onClick={reloadGame} className="account-btn-primary">
              <i className="fa-solid fa-rotate-right" aria-hidden="true" />
              {t('Try again')}
            </button>
            <Link to={backTo} className="account-btn-secondary">
              {t('Back')}
            </Link>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label={t('Close')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/5 hover:text-white"
            >
              <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mt-4 hidden justify-center max-[349px]:flex">
          <BalancePill t={t} />
        </div>

        <div className="mt-4 lg:hidden">
          <h1 className="text-lg font-bold text-white">{game.name}</h1>
          <p className="mt-0.5 text-xs text-zinc-500">{game.provider}</p>
        </div>

        {(relatedGames.length > 0 || relatedLoading || relatedError) && (
          <div className="mt-10">
            <GameSection
              title={`${t('More from')} ${game.provider}`}
              games={relatedGames}
              from={backTo}
              loading={relatedLoading}
              error={relatedError}
              onRetry={reloadRelated}
              emptyMessage="No related games are available right now."
            />
          </div>
        )}
      </main>
    </div>
  )
}

export default Game
