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
import { DomainNotConfiguredError, resolveSite } from './site/resolveSite'
import { restoreSiteColors, SiteConfigProvider } from './site/SiteConfigContext'

// El backoffice genera los enlaces de invitación como `/?invite=<token>` (query real,
// fuera del hash). Con HashRouter la ruta vive en el hash: se mueve ahí y se limpia
// el invite de la query para que no vuelva a dispararse (el resto, p. ej. ?site=, se queda).
const searchParams = new URLSearchParams(window.location.search)
const inviteToken = searchParams.get('invite')
if (inviteToken) {
  searchParams.delete('invite')
  const rest = searchParams.toString()
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${rest ? `?${rest}` : ''}#/promotions?invite=${encodeURIComponent(inviteToken)}`,
  )
}

// Sin sitio no se monta la app: el aviso sustituye a la pantalla de carga de index.html.
// Sin traducciones: aún no se sabe el idioma del sitio.
function showSiteError(error) {
  const root = document.getElementById('root')
  const unknownDomain = error instanceof DomainNotConfiguredError
  const box = document.createElement('main')
  box.className = 'site-error'
  const title = document.createElement('h1')
  title.textContent = unknownDomain ? 'Dominio no configurado' : 'No se pudo cargar el sitio'
  const text = document.createElement('p')
  text.textContent = unknownDomain
    ? `${window.location.hostname} no está asociado a ningún sitio.`
    : 'Puede ser tu conexión o un fallo temporal.'
  box.append(title, text)
  if (!unknownDomain) {
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.textContent = 'Reintentar'
    retry.addEventListener('click', () => window.location.reload())
    box.append(retry)
  }
  root.replaceChildren(box)
  console.error('[site]', error)
}

function mountApp() {
  restoreSiteColors()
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
}

// El dominio decide el sitio (marca) antes de montar nada: ver site/resolveSite.js.
resolveSite().then(mountApp, showSiteError)
