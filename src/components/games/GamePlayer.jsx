import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { buildLaunchUrl } from '../../api/integration'
import { useAuth } from '../../auth/AuthContext'
import { useLanguage } from '../../i18n/LanguageContext'
import LoadingSpinner from '../spinners/LoadingSpinner'

// Sin evento `load` del iframe pasado este tiempo, se ofrece reintentar.
const LOAD_TIMEOUT_MS = 15 * 1000

function Layer({ icon, title, text, children }) {
  return (
    <div
      role="alert"
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/75 px-6 text-center backdrop-blur-sm"
    >
      <i className={`${icon} text-3xl text-velora-red`} aria-hidden="true" />
      <h2 className="text-lg font-bold text-velora-text">{title}</h2>
      {text && <p className="max-w-md text-sm leading-relaxed text-zinc-300">{text}</p>}
      {children && <div className="mt-2 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  )
}

/**
 * Juego dentro de un iframe que apunta al servidor de integración con el token
 * del jugador (mismo flujo que el frontend oficial). Antes de lanzarlo se espera
 * a la ficha del juego (GET /games/{id}) para no abrir uno que no se puede jugar.
 *
 * Para reintentar la carga, el padre remonta este componente cambiando su `key`:
 * un iframe de otro dominio no se puede recargar de otra forma.
 */
function GamePlayer({ game, preview, fetching, fetchError, onRetryFetch, onReload, backTo }) {
  const { t } = useLanguage()
  const { auth } = useAuth()
  const [loaded, setLoaded] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const launchUrl = game && game.currencySupported !== false ? buildLaunchUrl(auth?.token, game.id) : null
  const artwork = (game ?? preview)?.image

  useEffect(() => {
    if (!launchUrl || loaded) return undefined
    const timer = window.setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [launchUrl, loaded])

  const backButton = (
    <Link to={backTo} className="account-btn-secondary">
      {t('Back')}
    </Link>
  )

  let layer = null

  if (fetchError && !game) {
    layer = (
      <Layer
        icon="fa-solid fa-triangle-exclamation"
        title={t('Game not available')}
        text={fetchError.message || t('This game is not available right now.')}
      >
        <button type="button" onClick={onRetryFetch} className="account-btn-primary">
          {t('Try again')}
        </button>
        {backButton}
      </Layer>
    )
  } else if (game?.currencySupported === false) {
    layer = (
      <Layer
        icon="fa-solid fa-coins"
        title={t('Game not available')}
        text={
          game.compatibleCurrencies.length > 0
            ? `${t('This game is not yet available in your currency.')} ${t('Available in')}: ${game.compatibleCurrencies.join(', ')}.`
            : t('This game is not yet available in your currency.')
        }
      >
        {backButton}
      </Layer>
    )
  } else if (game && !fetching && !launchUrl) {
    layer = (
      <Layer
        icon="fa-solid fa-plug-circle-xmark"
        title={t('Game not available')}
        text={t('The game could not be started. Please try again later.')}
      >
        {backButton}
      </Layer>
    )
  } else if (timedOut && !loaded) {
    layer = (
      <Layer
        icon="fa-solid fa-hourglass-half"
        title={t('This game is taking too long to load')}
        text={t('Check your connection and try again.')}
      >
        <button type="button" onClick={onReload} className="account-btn-primary">
          {t('Try again')}
        </button>
        {backButton}
      </Layer>
    )
  }

  return (
    <>
      {/* Mientras carga se ve la portada del juego difuminada, nunca una caja negra. */}
      {artwork && !loaded && (
        <img
          src={artwork}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-md"
        />
      )}

      {launchUrl && (
        <iframe
          src={launchUrl}
          title={game.name}
          allow="autoplay; fullscreen; encrypted-media; clipboard-write"
          allowFullScreen
          onLoad={() => {
            setLoaded(true)
            setTimedOut(false)
          }}
          className={`absolute inset-0 h-full w-full border-0 bg-black transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {!loaded && !layer && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <LoadingSpinner label={t('Loading game...')} />
        </div>
      )}

      {layer}
    </>
  )
}

export default GamePlayer
