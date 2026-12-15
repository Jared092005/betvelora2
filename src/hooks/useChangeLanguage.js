import { savePlayerLanguage } from '../api/locale'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/ToastContext'
import { baseLanguage } from '../i18n/languages'
import { useLanguage } from '../i18n/LanguageContext'
import { usePlayerLocale } from './usePlayerLocale'

/**
 * Selector de idioma de la web. Con sesión, el idioma también se guarda en la cuenta
 * (PUT /my-profile/locale/language), como en frontend/: así lo conoce el backend.
 * Solo si GET /my-profile/locale responde; si no, el cambio es solo en este navegador.
 *
 * - options: idiomas a ofrecer (los del sitio, limitados a los que permite la cuenta).
 * - changeLanguage(code): cambia al momento, sin recargar.
 */
export function useChangeLanguage() {
  const { languages, setLanguage, t } = useLanguage()
  const { status } = useAuth()
  const toast = useToast()
  const { locale, setLocale } = usePlayerLocale()
  const accountLanguage = status === 'authenticated' ? locale?.language : null
  const accountAllowed = Array.isArray(accountLanguage?.allowed) ? accountLanguage.allowed : null

  const accountBases = accountAllowed?.map(baseLanguage) ?? null
  const accountOptions = accountBases ? languages.filter((item) => accountBases.includes(item.code)) : []
  const options = accountOptions.length > 0 ? accountOptions : languages

  const changeLanguage = async (code) => {
    const accountCode = accountAllowed?.find((item) => baseLanguage(item) === code)
    const alreadySaved = !accountLanguage?.follows && baseLanguage(accountLanguage?.current) === code

    if (accountCode && !alreadySaved) {
      try {
        setLocale(await savePlayerLanguage(accountCode))
      } catch {
        toast.error({ title: t('Could not change the language.'), closeLabel: t('Close') })
        return
      }
    }

    setLanguage(code)
  }

  return { options, changeLanguage }
}
