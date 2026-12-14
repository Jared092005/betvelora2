import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'

import '@fortawesome/fontawesome-free/css/all.min.css'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext'
import { LogoutConfirmProvider } from './auth/LogoutConfirm'
import SplashScreen from './components/spinners/SplashScreen'
import { ToastProvider } from './components/ui/ToastContext'
import { LanguageProvider } from './i18n/LanguageContext'
import { LibraryProvider } from './library/LibraryContext'
import { SiteConfigProvider } from './site/SiteConfigContext'

// El backoffice genera los enlaces de invitación como `/?invite=<token>` (query real,
// fuera del hash). Con HashRouter la ruta vive en el hash: se mueve ahí y se limpia
// la query para que no vuelva a dispararse.
const inviteToken = new URLSearchParams(window.location.search).get('invite')
if (inviteToken) {
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}#/promotions?invite=${encodeURIComponent(inviteToken)}`,
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SiteConfigProvider>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <LibraryProvider>
              <HashRouter>
                <LogoutConfirmProvider>
                  <SplashScreen>
                    <App />
                  </SplashScreen>
                </LogoutConfirmProvider>
              </HashRouter>
            </LibraryProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </SiteConfigProvider>
  </StrictMode>,
)
