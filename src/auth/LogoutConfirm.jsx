import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/ToastContext'
import { useLanguage } from '../i18n/LanguageContext'
import { useAuth } from './AuthContext'

const LogoutConfirmContext = createContext(null)

/**
 * Flujo único de cierre de sesión para todos los botones de logout:
 * pide confirmación, cierra la sesión, vuelve a la portada y avisa con una notificación.
 */
export function LogoutConfirmProvider({ children }) {
  const { logout } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const requestLogout = useCallback(() => setOpen(true), [])
  const cancel = useCallback(() => setOpen(false), [])

  const confirm = () => {
    setOpen(false)
    // Primero se sale de la ruta actual: si era privada (/account), así no acaba en /login.
    navigate('/', { replace: true })
    logout()
    toast.success({
      title: t('Logged out'),
      message: t('You have logged out successfully.'),
      closeLabel: t('Close'),
    })
  }

  const value = useMemo(() => ({ requestLogout }), [requestLogout])

  return (
    <LogoutConfirmContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={open}
        title={t('Log out?')}
        description={t('You are about to log out of your account.')}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Logout')}
        onCancel={cancel}
        onConfirm={confirm}
      />
    </LogoutConfirmContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLogoutConfirm() {
  const context = useContext(LogoutConfirmContext)

  if (!context) {
    throw new Error('useLogoutConfirm must be used within LogoutConfirmProvider')
  }

  return context
}
