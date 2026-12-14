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

createRoot(document.getElementById('root')).render(
  <StrictMode>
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
  </StrictMode>,
)
