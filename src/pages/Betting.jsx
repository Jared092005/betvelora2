import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getSiteBrand } from '../api/client'
import { requestLaunch } from '../api/integration'
import { useAuth } from '../auth/AuthContext'
import LoadingSpinner from '../components/spinners/LoadingSpinner'
import { useProfileRefresh } from '../hooks/useBalance'
import { SPORTSBOOK_MOUNT_ID, useSportsbookEmbed } from '../hooks/useSportsbookEmbed'
import { useLanguage } from '../i18n/LanguageContext'
import { sportsbookService, useSiteNavigation } from '../site/navigation'
import { useSiteConfig } from '../site/SiteConfigContext'

/*
 * Apuestas deportivas (puerto de frontend/src/themes/template-v1/pages/BettingPage.jsx).
 *
 * El proveedor ocupa todo el área de contenido bajo nuestro Header: sin barra propia
 * ni marco, para que se lea como una página más del sitio. Se lanza por el mismo
 * servidor de integración que los juegos; sin sesión se abre con el jugador demo
 * del sitio (saldo 0, se puede mirar pero no apostar).
 *
 * En un móvil apaisado entra solo en modo inmersivo (sin Header): salir son dos
 * pasos, para que un toque sin querer no saque al jugador en mitad de una apuesta.
 */

/** Una sola espera para todo (petición de lanzamiento + carga del iframe). */
const WAIT_TIMEOUT_MS = 15 * 1000
/** El botón flotante del modo inmersivo se atenúa tras este tiempo sin tocar. */
const HANDLE_IDLE_MS = 3000
/** Mientras se apuesta el saldo cambia: se refresca como en la pantalla de juego. */
const BALANCE_REFRESH_MS = 20 * 1000
const IMMERSIVE_QUERY = '(orientation: landscape) and (max-height: 500px)'

function matchesImmersive() {
  return typeof window.matchMedia === 'function' && window.matchMedia(IMMERSIVE_QUERY).matches
}

function Layer({ icon, title, text, role = 'alert', children }) {
  return (
    <div
      role={role}
      aria-live={role === 'status' ? 'polite' : undefined}
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-velora-black px-6 text-center"
    >
      {icon && <i className={`${icon} text-3xl text-velora-red`} aria-hidden="true" />}
      <h2 className="text-lg font-bold text-velora-text">{title}</h2>
      {text && <p className="max-w-md text-sm leading-relaxed text-velora-muted">{text}</p>}
      {children && <div className="mt-2 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  )
}

const iconButtonClass =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-velora-red/50 hover:text-velora-text'

function Betting() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const { config } = useSiteConfig()
  const { homeRoute } = useSiteNavigation()
  const gameId = sportsbookService(config)?.gameId ?? null
  const token = auth?.token || null

  useProfileRefresh({ intervalMs: BALANCE_REFRESH_MS })

  const stageRef = useRef(null)
  const [attempt, setAttempt] = useState(0)
  // Cada lanzamiento tiene su clave: lo que llega de uno anterior se ignora solo.
  const requestKey = `${gameId}|${token ?? 'demo'}|${attempt}`
  const [launch, setLaunch] = useState({ key: null, url: null, embed: null, error: null })
  const [loadedKey, setLoadedKey] = useState(null)
  // Fallo del SDK del proveedor (si lo usa): { key, reason }.
  const [embedFailure, setEmbedFailure] = useState({ key: null, reason: '' })
  const [timedOutKey, setTimedOutKey] = useState(null)
  const [helpOn, setHelpOn] = useState(false)

  const [immersive, setImmersive] = useState(matchesImmersive)
  const [handleIdle, setHandleIdle] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  const current = launch.key === requestKey ? launch : null
  const url = current?.url ?? null
  const loaded = loadedKey === requestKey
  const embedFailed = embedFailure.key === requestKey
  const failed = embedFailed || Boolean(current?.error)
  const timedOut = timedOutKey === requestKey

  /* ---------- Lanzamiento ---------- */

  useEffect(() => {
    if (!gameId) return undefined

    const controller = new AbortController()

    requestLaunch({ token, gameId, site: getSiteBrand(), signal: controller.signal })
      .then(({ url: launchUrl, embed }) => {
        setLaunch({ key: requestKey, url: launchUrl, embed, error: null })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        setLaunch({ key: requestKey, url: null, embed: null, error })
      })

    return () => controller.abort()
  }, [gameId, token, requestKey])

  const markLoaded = useCallback(() => setLoadedKey(requestKey), [requestKey])
  const markFailed = useCallback((reason) => setEmbedFailure({ key: requestKey, reason: reason || '' }), [requestKey])

  const sportsbook = useSportsbookEmbed(url, current?.embed, { onReady: markLoaded, onFailed: markFailed })

  // La espera cubre la petición y la carga del iframe: si algo se queda colgado,
  // siempre se acaba en un mensaje y no en una pantalla en blanco.
  useEffect(() => {
    if (!gameId || loaded || failed) return undefined
    const timer = window.setTimeout(() => setTimedOutKey(requestKey), WAIT_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [gameId, loaded, failed, requestKey])

  // Diagnóstico en la consola del navegador (sin el token): qué falló y qué respondió el servidor.
  useEffect(() => {
    if (!gameId) {
      console.warn('[betting] Sin gameId: el servicio sportsbook_iframe no tiene juego configurado en este sitio.')
      return
    }
    if (current?.error) {
      console.warn('[betting] Lanzamiento rechazado', {
        status: current.error.status,
        code: current.error.code,
        reason: current.error.reason,
        sesion: Boolean(token),
      })
    } else if (embedFailed) {
      console.warn('[betting] Falló el SDK del proveedor', { reason: embedFailure.reason, embed: current?.embed })
    }
  }, [gameId, current, embedFailed, embedFailure.reason, token])

  /* ---------- Modo inmersivo (móvil apaisado) ---------- */

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const query = window.matchMedia(IMMERSIVE_QUERY)
    const apply = (event) => {
      setImmersive(event.matches)
      if (!event.matches) setSheetOpen(false)
    }
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])

  // El documento no debe desplazarse por debajo del escenario a pantalla completa.
  useEffect(() => {
    if (!immersive) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [immersive])

  // El botón flotante se aparta (se atenúa) tras unos segundos sin tocar la pantalla.
  useEffect(() => {
    if (!immersive) return undefined

    let timer = window.setTimeout(() => setHandleIdle(true), HANDLE_IDLE_MS)
    const wake = () => {
      setHandleIdle(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setHandleIdle(true), HANDLE_IDLE_MS)
    }
    const node = stageRef.current
    node?.addEventListener('pointerdown', wake)
    node?.addEventListener('pointermove', wake, { passive: true })

    return () => {
      window.clearTimeout(timer)
      node?.removeEventListener('pointerdown', wake)
      node?.removeEventListener('pointermove', wake)
    }
  }, [immersive])

  const leaveImmersive = useCallback(() => {
    setSheetOpen(false)
    setHandleIdle(false)
    setImmersive(false)
  }, [])

  const retry = useCallback(() => {
    setHelpOn(false)
    setAttempt((count) => count + 1)
  }, [])

  // Salida en dos pasos: en modo inmersivo, "Volver" primero devuelve el Header.
  const goBack = useCallback(() => {
    if (immersive) {
      leaveImmersive()
      return
    }
    navigate(homeRoute)
  }, [immersive, leaveImmersive, navigate, homeRoute])

  /* ---------- Capas ---------- */

  const currencyError = current?.error?.code === 'GAME_CURRENCY_UNSUPPORTED'
  // Sin gameId el servicio está activo pero sin configurar: no hay nada que reintentar.
  const broken = !gameId || failed
  const backButton = (
    <button type="button" onClick={goBack} className="account-btn-secondary">
      {t('Go back')}
    </button>
  )
  const retryButton = (
    <button type="button" onClick={retry} className="account-btn-primary">
      <i className="fa-solid fa-rotate-right" aria-hidden="true" />
      {t('Try again')}
    </button>
  )

  let layer = null

  if (broken) {
    const currencies = current?.error?.compatible?.length ? current.error.compatible : current?.error?.accepted ?? []
    // Motivo que da el servidor de integración (p. ej. "Invalid token."). Solo sin motivo
    // conocido se dice "mantenimiento": así no se confunde un fallo concreto con una parada.
    const reason =
      current?.error?.reason ||
      (embedFailed ? embedFailure.reason : '') ||
      (!gameId ? 'Betting is not configured for this site.' : '')
    layer = (
      <Layer
        icon={
          currencyError
            ? 'fa-solid fa-coins'
            : reason
              ? 'fa-solid fa-triangle-exclamation'
              : 'fa-solid fa-screwdriver-wrench'
        }
        title={t('Betting is not available right now')}
        text={
          currencyError
            ? `${t('This game is not yet available in your currency.')}${
                currencies.length ? ` ${t('Available in')}: ${currencies.join(', ')}.` : ''
              }`
            : reason
              ? `${t('The game server could not open the betting section.')} ${t('Reason')}: ${t(reason)}${
                  t(reason) !== reason ? ` (${reason})` : ''
                }`
              : t('The sports section is under maintenance. Please come back later.')
        }
      >
        {/* Reintentar no cambia la moneda: para ese caso no se ofrece. */}
        {gameId && !currencyError && retryButton}
        {backButton}
      </Layer>
    )
  } else if (timedOut && !loaded) {
    layer = (
      <Layer
        icon="fa-solid fa-hourglass-half"
        title={t('This is taking too long to load')}
        text={t('Check your connection and try again.')}
      >
        {retryButton}
        {backButton}
      </Layer>
    )
  } else if (!loaded) {
    layer = (
      <div role="status" aria-live="polite" className="absolute inset-0 z-10 flex items-center justify-center bg-velora-black">
        <LoadingSpinner label={t('Loading betting')} />
      </div>
    )
  }

  const helpLabel = t('Trouble loading this section?')
  const frameClass = `block h-full w-full border-0 bg-velora-black transition-opacity duration-300 ${
    loaded ? 'opacity-100' : 'opacity-0'
  }`

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div
        ref={stageRef}
        className={
          immersive
            ? 'fixed inset-0 z-[70] h-dvh w-full overflow-hidden bg-velora-black'
            : 'relative h-[calc(100dvh-4rem)] w-full overflow-hidden bg-velora-black'
        }
      >
        {!broken &&
          url &&
          (sportsbook.enabled ? (
            <div
              key={requestKey}
              id={SPORTSBOOK_MOUNT_ID}
              className={`${frameClass} [&_iframe]:block [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0`}
            />
          ) : (
            <iframe
              key={requestKey}
              src={url}
              title={t('Betting')}
              allow="autoplay; fullscreen; encrypted-media; clipboard-write"
              allowFullScreen
              onLoad={markLoaded}
              className={frameClass}
            />
          ))}

        {layer}

        {/* Solo a petición del jugador (desde el menú inmersivo): no hay forma fiable
            de detectar desde fuera que el proveedor falló, así que no se adivina. */}
        {helpOn && (
          <div
            id="betting-help"
            role="group"
            aria-label={helpLabel}
            className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-velora-card/95 px-4 py-3 shadow-2xl backdrop-blur-sm sm:inset-x-auto sm:right-4 sm:bottom-4"
          >
            <span className="mr-auto text-sm font-semibold text-zinc-200">{helpLabel}</span>
            {retryButton}
            {backButton}
            <button
              type="button"
              onClick={() => setHelpOn(false)}
              aria-label={t('Close')}
              title={t('Close')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/5 hover:text-velora-text"
            >
              <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
            </button>
          </div>
        )}

        {immersive && (
          <>
            <button
              type="button"
              onClick={() => setSheetOpen((open) => !open)}
              aria-label={t('Section menu')}
              title={t('Section menu')}
              aria-expanded={sheetOpen}
              className={`absolute left-2 top-2 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-velora-black/70 text-velora-text shadow-lg backdrop-blur-sm transition-opacity duration-300 ${
                handleIdle && !sheetOpen ? 'opacity-35' : 'opacity-100'
              }`}
            >
              <i className="fa-solid fa-compress text-sm" aria-hidden="true" />
            </button>

            {sheetOpen && (
              <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-velora-black/95 py-2 pl-16 pr-3 shadow-2xl backdrop-blur-md">
                <span className="mr-auto truncate text-sm font-bold uppercase tracking-wider text-velora-text">
                  {t('Betting')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false)
                    setHelpOn(true)
                  }}
                  aria-label={helpLabel}
                  title={helpLabel}
                  aria-controls="betting-help"
                  className={iconButtonClass}
                >
                  <i className="fa-regular fa-circle-question text-sm" aria-hidden="true" />
                </button>
                <button type="button" onClick={retry} aria-label={t('Try again')} title={t('Try again')} className={iconButtonClass}>
                  <i className="fa-solid fa-rotate-right text-sm" aria-hidden="true" />
                </button>
                {/* Primer paso de la salida: vuelve a la vista normal, sin dejar la sección. */}
                <button type="button" onClick={leaveImmersive} className="account-btn-secondary">
                  {t('Exit fullscreen')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Betting
