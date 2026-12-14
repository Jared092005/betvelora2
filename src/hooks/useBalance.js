import { useEffect, useMemo, useState } from 'react'

import { peekCache } from '../api/cache'
import { fetchSiteCurrency } from '../api/site'
import { useAuth } from '../auth/AuthContext'
import { useLanguage } from '../i18n/LanguageContext'
import { currencyCode, formatMoney } from '../utils/money'

const EMPTY = '—'

function hasAmount(value) {
  return value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))
}

/** Moneda del sitio (para invitados); '' mientras no se sabe. */
function useSiteCurrency(enabled) {
  const [currency, setCurrency] = useState(() => peekCache('site:currency') ?? '')

  useEffect(() => {
    if (!enabled) return undefined
    let active = true
    fetchSiteCurrency()
      .then((code) => {
        if (active) setCurrency(code)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [enabled])

  return currency
}

/**
 * Saldo del jugador a partir de GET /my-profile (API.md, modelo `Profile`).
 * `format(amount)` respeta la moneda y los decimales del perfil, y devuelve "—"
 * mientras el dato no ha llegado, en vez de un 0 que no es real.
 */
export function useBalance() {
  const { user } = useAuth()
  const { language } = useLanguage()
  // Sin perfil (invitado) los importes se muestran en la moneda del sitio.
  const siteCurrency = useSiteCurrency(!user?.Currency)

  return useMemo(() => {
    const currency = user?.Currency || siteCurrency || null
    const format = (amount) => (hasAmount(amount) ? formatMoney(amount, currency, language) : EMPTY)

    return {
      ready: hasAmount(user?.LocalBalance),
      currency: currencyCode(currency),
      total: user?.LocalBalance,
      withdrawable: user?.Withdrawable,
      nonWithdrawable: user?.NonWithdrawable,
      bonus: user?.Bonus,
      lockedWinnings: user?.LockedWinnings,
      isEmpty: hasAmount(user?.LocalBalance) && Number(user.LocalBalance) <= 0,
      format,
    }
  }, [user, language, siteCurrency])
}

/**
 * Refresca el perfil al montar la pantalla (si el último tiene más de 5 s) y,
 * opcionalmente, cada `intervalMs` mientras la pestaña está visible.
 */
export function useProfileRefresh({ intervalMs = 0 } = {}) {
  const { status, refreshProfile } = useAuth()

  useEffect(() => {
    if (status !== 'authenticated') return undefined

    refreshProfile({ maxAgeMs: 5000 }).catch(() => {})

    if (!intervalMs) return undefined

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshProfile().catch(() => {})
    }, intervalMs)

    return () => window.clearInterval(interval)
  }, [status, intervalMs, refreshProfile])
}
