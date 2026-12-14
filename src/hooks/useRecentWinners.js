import { useEffect, useMemo, useState } from 'react'

import { peekCache } from '../api/cache'
import { fetchRecentWinners, WINNERS_PATH } from '../api/winners'
import { useLanguage } from '../i18n/LanguageContext'
import { formatMoney } from '../utils/money'
import { toWinnerCard } from '../utils/winners'

const LIMIT = 12

/**
 * Ganadores recientes ya listos para el banner (ID de jugador enmascarado).
 * - Sin endpoint configurado: no pide nada → { winners: [], loading: false }.
 * - Error o lista vacía: [] → el banner no se pinta.
 */
export function useRecentWinners() {
  const { language } = useLanguage()
  const enabled = Boolean(WINNERS_PATH)
  const [state, setState] = useState(() => {
    const cachedWins = enabled ? peekCache(`winners:${LIMIT}`) : null
    return { loaded: Boolean(cachedWins) || !enabled, wins: cachedWins ?? [] }
  })

  useEffect(() => {
    if (!enabled) return undefined
    let active = true

    fetchRecentWinners({ limit: LIMIT })
      .then((wins) => {
        if (active) setState({ loaded: true, wins })
      })
      .catch(() => {
        // Sin ganadores que enseñar: el banner simplemente no aparece.
        if (active) setState({ loaded: true, wins: [] })
      })

    return () => {
      active = false
    }
  }, [enabled])

  const winners = useMemo(
    () =>
      state.wins.map((win) =>
        toWinnerCard(win, {
          language,
          formatAmount: (amount, currency) => formatMoney(amount, currency, language),
        }),
      ),
    [state.wins, language],
  )

  return { winners, loading: enabled && !state.loaded }
}
