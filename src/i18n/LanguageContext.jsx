import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { fetchSiteTranslations } from '../api/site'
import { useSiteConfig } from '../site/SiteConfigContext'
import es from './locales/es'
import fr from './locales/fr'
import it from './locales/it'
import pt from './locales/pt'
import tr from './locales/tr'
import { baseLanguage, SUPPORTED_CODES, SUPPORTED_LANGUAGES } from './languages'

const LanguageContext = createContext(null)

// Diccionarios por idioma (mismos idiomas que frontend/). Inglés no tiene: las claves
// ya son el texto en inglés, y una clave sin traducción se muestra así.
const DICTIONARIES = { es, fr, it, pt, tr }

const STORAGE_KEY = 'velora-language'

function translate(value, language, overrides) {
  if (!value) return value

  // Textos editados en el backoffice: mandan sobre el diccionario (también en inglés).
  if (overrides && typeof overrides[value] === 'string' && overrides[value]) return overrides[value]

  return DICTIONARIES[language]?.[value] || value
}

/** Sustituye {nombre} por params.nombre (como translator() de frontend/). */
function interpolate(text, params) {
  if (!params || typeof text !== 'string') return text
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] !== undefined && params[name] !== null ? String(params[name]) : match,
  )
}

export function LanguageProvider({ children }) {
  const { config } = useSiteConfig()
  // Idioma elegido por el jugador (null = aún no ha elegido: manda el del sitio).
  const [chosen, setChosen] = useState(() => {
    if (typeof window === 'undefined') return null
    return window.localStorage.getItem(STORAGE_KEY)
  })
  const [overrides, setOverrides] = useState({ language: null, map: {} })

  // Idiomas permitidos por el sitio (config.localization.languages) que esta app tiene.
  const languages = useMemo(() => {
    const allowed = config?.localization?.languages
    if (!Array.isArray(allowed) || allowed.length === 0) return SUPPORTED_LANGUAGES
    const bases = allowed.map(baseLanguage)
    const list = SUPPORTED_LANGUAGES.filter((item) => bases.includes(item.code))
    return list.length > 0 ? list : SUPPORTED_LANGUAGES
  }, [config?.localization?.languages])

  const codes = languages.map((item) => item.code)
  const siteDefault = baseLanguage(config?.localization?.default_lang)
  const defaultLanguage = codes.includes(siteDefault) ? siteDefault : codes.includes('es') ? 'es' : codes[0]
  // Un idioma guardado que el sitio ya no ofrece deja de valer: se vuelve al del sitio.
  const language = chosen && codes.includes(chosen) && SUPPORTED_CODES.includes(chosen) ? chosen : defaultLanguage

  // Acepta códigos del sitio ("es_ES") o base ("es"); null = volver al idioma del sitio.
  const setLanguage = useCallback((nextLanguage) => {
    const code = nextLanguage ? baseLanguage(nextLanguage) : null
    setChosen(code)
    if (code) window.localStorage.setItem(STORAGE_KEY, code)
    else window.localStorage.removeItem(STORAGE_KEY)
  }, [])

  // <html lang> = idioma en el que se pinta la página (lectores de pantalla, mayúsculas…).
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  // Textos editados en el backoffice para el idioma activo.
  useEffect(() => {
    let active = true

    fetchSiteTranslations(language)
      .then((map) => {
        if (active) setOverrides({ language, map })
      })
      .catch(() => {
        // Sin textos del backoffice: se usa el diccionario de la app.
      })

    return () => {
      active = false
    }
  }, [language])

  const activeOverrides = overrides.language === language ? overrides.map : null

  const value = useMemo(
    () => ({
      language,
      languages,
      setLanguage,
      t: (text, params) => interpolate(translate(text, language, activeOverrides), params),
    }),
    [language, languages, setLanguage, activeOverrides],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }

  return context
}
