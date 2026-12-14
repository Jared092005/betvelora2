import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { loginPathFor } from '../../auth/redirect'
import { useLanguage } from '../../i18n/LanguageContext'
import LoadingSpinner from '../spinners/LoadingSpinner'

/** Protege una ruta: sin sesión redirige a /login?next=<ruta actual>. */
function RequireAuth({ children }) {
  const { status, user } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()

  if (status === 'checking' && !user) {
    return <LoadingSpinner label={t('Loading...')} className="min-h-[50vh] flex-1" />
  }

  if (status === 'guest') {
    return <Navigate to={loginPathFor(location)} replace />
  }

  return children
}

export default RequireAuth
