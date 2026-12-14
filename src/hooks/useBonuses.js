import { useCallback, useEffect, useState } from 'react'

import { fetchActiveBonus, fetchBonusCampaigns, fetchMyBonuses, fetchPublicOffers } from '../api/bonuses'
import { useAuth } from '../auth/AuthContext'

/** Ofertas públicas del sitio (para invitados). */
export function usePublicOffers({ enabled = true } = {}) {
  const [nonce, setNonce] = useState(0)
  const requestKey = `${enabled}-${nonce}`
  const [state, setState] = useState({ key: null, offers: [], error: null })

  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()

    fetchPublicOffers({ signal: controller.signal })
      .then((offers) => setState({ key: requestKey, offers, error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: requestKey, offers: [], error })
      })

    return () => controller.abort()
  }, [enabled, requestKey])

  const ready = state.key === requestKey

  return {
    offers: enabled && ready ? state.offers : [],
    loading: enabled && !ready,
    error: enabled && ready ? state.error : null,
    reload: useCallback(() => setNonce((value) => value + 1), []),
  }
}

/**
 * Bonos del jugador: campañas reclamables, bono activo y (opcional) historial.
 * Cada parte falla por separado: que no cargue el historial no oculta el bono activo.
 */
export function usePlayerBonuses({ enabled = true, history = false } = {}) {
  const { auth, isAuthenticated } = useAuth()
  const token = isAuthenticated ? auth?.token ?? null : null
  const active = Boolean(enabled && token)
  const [nonce, setNonce] = useState(0)
  const requestKey = JSON.stringify([token, history, nonce])
  const [state, setState] = useState({ key: null, campaigns: [], activeBonus: null, history: [], errors: {} })

  useEffect(() => {
    if (!active) return undefined
    const controller = new AbortController()
    const options = { signal: controller.signal }

    Promise.allSettled([
      fetchBonusCampaigns(options),
      fetchActiveBonus(options),
      history ? fetchMyBonuses(options) : Promise.resolve([]),
    ]).then(([campaigns, activeBonus, mine]) => {
      if (controller.signal.aborted) return
      setState({
        key: requestKey,
        campaigns: campaigns.status === 'fulfilled' ? campaigns.value : [],
        activeBonus: activeBonus.status === 'fulfilled' ? activeBonus.value : null,
        history: mine.status === 'fulfilled' ? mine.value : [],
        errors: {
          campaigns: campaigns.status === 'rejected' ? campaigns.reason : null,
          activeBonus: activeBonus.status === 'rejected' ? activeBonus.reason : null,
          history: mine.status === 'rejected' ? mine.reason : null,
        },
      })
    })

    return () => controller.abort()
  }, [active, history, requestKey])

  const ready = state.key === requestKey

  return {
    campaigns: active && ready ? state.campaigns : [],
    activeBonus: active && ready ? state.activeBonus : null,
    history: active && ready ? state.history : [],
    errors: active && ready ? state.errors : {},
    loading: active && !ready,
    reload: useCallback(() => setNonce((value) => value + 1), []),
  }
}
