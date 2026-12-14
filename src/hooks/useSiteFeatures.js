import { useMemo } from 'react'

import { DEFAULT_FEATURES, siteFeatures } from '../api/site'
import { useSiteConfig } from '../site/SiteConfigContext'

/**
 * Opciones de acceso del sitio (Turnstile, registro sin email, sitio privado),
 * sacadas de la configuración que ya carga SiteConfigProvider.
 */
export function useSiteFeatures() {
  const { config, status } = useSiteConfig()
  const features = useMemo(() => (config ? siteFeatures(config) : DEFAULT_FEATURES), [config])

  return { features, loading: status === 'loading' }
}
