import { Navigate, NavLink, useParams, useSearchParams } from 'react-router-dom'

import { cardClass } from '../../components/cashier/styles'
import PreferencesCard from '../../components/others/PreferencesCard'
import WalletConverter from '../../components/others/WalletConverter'
import WalletsList from '../../components/others/WalletsList'
import { useLanguage } from '../../i18n/LanguageContext'
import PersonalInformation from './PersonalInformation'

/*
 * "Otros" (puerto de /others de frontend/, template-v1/pages/PersonalInfoPage.jsx):
 * la última entrada del menú de la cuenta, con cuatro subsecciones y una URL cada una
 * para poder enlazarlas (p. ej. el botón "Convertir" de un monedero):
 * información personal, preferencias (moneda + idioma), monederos y conversiones.
 */
const OTHERS_SECTIONS = [
  {
    key: 'personal',
    label: 'Personal information',
    icon: 'fa-regular fa-user',
    lead: 'Keep your account details up to date.',
  },
  {
    key: 'preferences',
    label: 'Preferences',
    icon: 'fa-solid fa-language',
    lead: 'Choose the currency and the language of your account.',
    card: { title: 'Currency and language', icon: 'fa-solid fa-language' },
  },
  {
    key: 'wallets',
    label: 'Wallets',
    icon: 'fa-solid fa-wallet',
    lead: 'Your balance in each currency. Switching currency never converts your balances.',
    card: { title: 'Your wallets', icon: 'fa-solid fa-wallet' },
  },
  {
    key: 'conversions',
    label: 'Conversions',
    icon: 'fa-solid fa-right-left',
    lead: 'Move money between your wallets at the current exchange rate.',
    card: { title: 'Currency converter', icon: 'fa-solid fa-right-left' },
  },
]

function SectionBody({ section, initialFrom }) {
  switch (section.key) {
    case 'preferences':
      return <PreferencesCard />
    case 'wallets':
      return <WalletsList />
    case 'conversions':
      // La key reinicia el conversor si se llega desde otro monedero (?from=).
      return <WalletConverter key={initialFrom} initialFrom={initialFrom} />
    default:
      return null
  }
}

function Others() {
  const { t } = useLanguage()
  const { section: sectionKey } = useParams()
  const [searchParams] = useSearchParams()
  const section = OTHERS_SECTIONS.find((item) => item.key === sectionKey)

  if (!section) return <Navigate to="/account/others/personal" replace />

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-black uppercase tracking-wide text-velora-text">
          <i className="fa-solid fa-gear text-casino-scarlet" aria-hidden="true" />
          {t('Others')}
        </h1>

        <nav aria-label={t('Others')} className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
          {OTHERS_SECTIONS.map((item) => (
            <NavLink
              key={item.key}
              to={`/account/others/${item.key}`}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-velora-red text-velora-text shadow-md shadow-velora-ruby/25'
                    : 'border border-white/10 bg-white/[0.03] text-velora-muted hover:bg-white/[0.07] hover:text-velora-text'
                }`
              }
            >
              <i className={`${item.icon} text-[11px]`} aria-hidden="true" />
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
      </div>

      <section aria-labelledby="others-section-title" className="space-y-6">
        <div>
          <h2 id="others-section-title" className="flex items-center gap-3 text-xl font-bold text-velora-text">
            <i className={`${section.icon} text-velora-muted`} aria-hidden="true" />
            {t(section.label)}
          </h2>
          <p className="mt-2 text-sm text-velora-muted">{t(section.lead)}</p>
        </div>

        {section.key === 'personal' ? (
          <PersonalInformation />
        ) : (
          <div className={`${cardClass} p-6`}>
            <h3 className="flex items-center gap-3 border-b border-white/[0.06] pb-4 text-base font-bold text-velora-text">
              <i className={`${section.card.icon} text-zinc-300`} aria-hidden="true" />
              {t(section.card.title)}
            </h3>
            <SectionBody section={section} initialFrom={searchParams.get('from') ?? ''} />
          </div>
        )}
      </section>
    </div>
  )
}

export default Others
