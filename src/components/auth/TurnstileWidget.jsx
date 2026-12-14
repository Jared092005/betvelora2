import { useEffect, useRef } from 'react'

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let scriptPromise = null

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_SRC
      script.async = true
      script.onload = () =>
        window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile no disponible'))
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('No se pudo cargar Turnstile'))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

/**
 * Captcha de Cloudflare Turnstile. Entrega el token con `onToken` y lo vacía
 * cuando caduca o falla. El token es de un solo uso: para pedir otro tras un
 * intento fallido, remonta el componente cambiando su `key`.
 */
function TurnstileWidget({ siteKey, onToken }) {
  const containerRef = useRef(null)
  const onTokenRef = useRef(onToken)

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    if (!siteKey) return undefined

    let cancelled = false
    let widgetId = null

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return

        widgetId = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (token) => onTokenRef.current?.(token),
          'expired-callback': () => onTokenRef.current?.(''),
          'error-callback': () => onTokenRef.current?.(''),
        })
      })
      .catch(() => onTokenRef.current?.(''))

    return () => {
      cancelled = true
      if (widgetId !== null) window.turnstile?.remove(widgetId)
    }
  }, [siteKey])

  return <div ref={containerRef} className="flex min-h-[65px] justify-center" />
}

export default TurnstileWidget
