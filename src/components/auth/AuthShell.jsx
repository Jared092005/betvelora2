import { Link } from 'react-router-dom'

import { useLanguage } from '../../i18n/LanguageContext'
import Logo from '../ui/Logo'

function AuthShell({
  active,
  showTabs = true,
  panelClassName = 'max-w-2xl',
  backgroundClassName = 'bg-casino-pattern bg-[radial-gradient(circle_at_50%_0%,color-mix(in_srgb,var(--color-velora-red)_16%,transparent),transparent_55%)]',
  children,
}) {
  const { t } = useLanguage()
  const tabClass = (isActive) =>
    [
      'flex-1 rounded-full py-3 text-center text-sm font-semibold transition-all',
      isActive
        ? 'border border-velora-red bg-velora-red/10 text-velora-red-light shadow-[0_0_18px_color-mix(in_srgb,var(--color-velora-red)_25%,transparent)]'
        : 'text-velora-muted hover:text-velora-text',
    ].join(' ')

  return (
    <div className={`flex min-h-screen flex-col items-center justify-center px-4 py-10 ${backgroundClassName}`}>
      <div className="mb-8">
        <Logo className="h-16" link={false} />
      </div>

      <div className={`w-full ${panelClassName} rounded-3xl border border-white/10 bg-velora-card/95 p-8 shadow-2xl lg:p-12`}>
        {showTabs && (
          <div className="mx-auto mb-10 flex max-w-md items-center rounded-full border border-white/10 bg-black/40 p-1">
            <Link to="/login" className={tabClass(active === 'login')}>
              {t('Login')}
            </Link>
            <Link to="/register" className={tabClass(active === 'register')}>
              {t('Register')}
            </Link>
          </div>
        )}

        {children}
      </div>
    </div>
  )
}

export default AuthShell
