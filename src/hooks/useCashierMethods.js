import { useCallback, useEffect, useState } from 'react'

import { fetchPaymentAvailability, fetchPaymentMethods } from '../api/cashier'

/**
 * Métodos de pago y disponibilidad por moneda de un flujo del cajero
 * (`kind` = 'deposit' | 'withdrawal'). Estados de carga separados por causa:
 * 'loading' | 'ready' | 'error' — "no hay métodos" solo se dice con la lista en la mano.
 */
export function useCashierMethods(kind) {
  const [nonce, setNonce] = useState(0)
  const requestKey = `${kind}-${nonce}`
  const [state, setState] = useState({ key: null, methods: [], availability: null, error: null })

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }

    Promise.all([
      fetchPaymentMethods(kind, options),
      // La disponibilidad es complementaria: si falla, se opera como sitio de una sola moneda.
      fetchPaymentAvailability(kind, options).catch((error) => {
        if (error?.name === 'AbortError') throw error
        return null
      }),
    ])
      .then(([methods, availability]) => {
        setState({ key: requestKey, methods, availability, error: null })
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: requestKey, methods: [], availability: null, error })
      })

    return () => controller.abort()
  }, [kind, requestKey])

  const reload = useCallback(() => setNonce((value) => value + 1), [])
  const current = state.key === requestKey ? state : null

  return {
    status: !current ? 'loading' : current.error ? 'error' : 'ready',
    methods: current?.methods ?? [],
    availability: current?.availability ?? null,
    error: current?.error ?? null,
    reload,
  }
}
