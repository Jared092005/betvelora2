import { useEffect, useState } from 'react'

import { peekCache } from '../api/cache'
import { DEFAULT_FEATURES, fetchSiteFeatures } from '../api/site'

/** Opciones de acceso del sitio (Turnstile, registro sin email). Ver api/site.js. */
export function useSiteFeatures() {
  const [state, setState] = useState(() => {
    const cachedFeatures = peekCache('site:features')
    return cachedFeatures
      ? { features: cachedFeatures, loading: false }
      : { features: DEFAULT_FEATURES, loading: true }
  })

  useEffect(() => {
    let active = true

    fetchSiteFeatures()
      .then((features) => {
        if (active) setState({ features, loading: false })
      })
      .catch(() => {
        if (active) setState({ features: DEFAULT_FEATURES, loading: false })
      })

    return () => {
      active = false
    }
  }, [])

  return state
}
