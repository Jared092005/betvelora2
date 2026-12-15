import { useEffect, useRef } from 'react'

/**
 * Monta una casa de apuestas que no puede vivir en un `<iframe src>` simple
 * (puerto de frontend/src/lib/sportsbook-embed.js).
 *
 * El integrador indica en la respuesta de lanzamiento (`message.embed`) si el
 * proveedor necesita su propio SDK: ese SDK hace un intercambio por postMessage
 * con la página que lo enmarca y construye él mismo el iframe dentro de un
 * contenedor. Para el resto de proveedores `embed` no viene y la página usa un
 * iframe normal.
 */

/** Dónde se le pide al SDK que construya el iframe (un selector, como documenta el proveedor). */
export const SPORTSBOOK_MOUNT_ID = 'sportsbookapi-mount'

/** Una sola carga en curso por URL: volver a montar la página no descarga el SDK otra vez. */
const scriptLoads = new Map()

function loadSdk(src) {
  if (scriptLoads.has(src)) return scriptLoads.get(src)

  const pending = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-sportsbookapi-sdk]')

    if (existing && existing.getAttribute('src') === src) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('sdk_load_failed')))
      return
    }

    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.setAttribute('data-sportsbookapi-sdk', '1')
    script.addEventListener('load', () => resolve())
    script.addEventListener('error', () => reject(new Error('sdk_load_failed')))
    document.head.appendChild(script)
  })

  // Una carga fallida no se guarda: la sección tiene botón de reintentar.
  pending.catch(() => scriptLoads.delete(src))
  scriptLoads.set(src, pending)

  return pending
}

/**
 * Devuelve `{ enabled }`. Con `enabled` el llamador pinta un contenedor vacío con
 * `id={SPORTSBOOK_MOUNT_ID}` y este hook se encarga de su interior; sin él, pinta
 * su iframe. `onReady` / `onFailed` equivalen al `load` / `error` del iframe.
 */
export function useSportsbookEmbed(url, embed, { onReady, onFailed } = {}) {
  const enabled = Boolean(url && embed && embed.sdk && embed.global)

  // En una ref para que unos callbacks nuevos en cada render no desmonten el SDK.
  const callbacks = useRef({ onReady, onFailed })
  useEffect(() => {
    callbacks.current = { onReady, onFailed }
  })

  const sdkUrl = enabled ? embed.sdk : null
  const global = enabled ? embed.global : null
  const origin = enabled ? embed.origin : null

  useEffect(() => {
    if (!enabled) return undefined

    let alive = true
    let handle = null
    let ready = false

    const markReady = () => {
      if (ready || !alive) return
      ready = true
      callbacks.current.onReady?.()
    }

    // SDK del proveedor: `mount(target, options)` construye el iframe con la
    // `launchUrl` del servidor y devuelve un handle con `destroy()`. Listo = su
    // evento `ready` o, como respaldo, el `load` del iframe que crea.
    loadSdk(sdkUrl)
      .then(() => {
        if (!alive) return

        const sdk = window[global]
        if (!sdk || typeof sdk.mount !== 'function') throw new Error('sdk_unavailable')

        handle = sdk.mount(`#${SPORTSBOOK_MOUNT_ID}`, {
          sportsOrigin: origin || undefined,
          launchUrl: url,
          view: 'full',
          onEvent: (event) => {
            if (event?.type === 'ready') markReady()
          },
        })
        handle?.element?.addEventListener('load', markReady)
      })
      .catch((error) => {
        // El motivo llega al llamador: el script del proveedor no cargó o no expone el SDK.
        if (alive) callbacks.current.onFailed?.(error?.message === 'sdk_unavailable'
          ? 'The betting provider script loaded but did not start.'
          : 'The betting provider script could not be loaded.')
      })

    return () => {
      alive = false
      try {
        handle?.destroy?.()
      } catch {
        /* salir de la sección nunca debe fallar */
      }
    }
  }, [enabled, url, sdkUrl, global, origin])

  return { enabled }
}
