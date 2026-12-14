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
    // El estado de la navegación (p. ej. desde dónde se abrió un juego) se guarda
    // para devolvérselo a la ruta original después del login.
    return <Navigate to={loginPathFor(location)} replace state={{ returnState: location.state ?? null }} />
  }

  return children
}

export default RequireAuth
