// Idiomas que esta app tiene traducidos, con su nombre nativo. El sitio decide cuáles
// se ofrecen (config.localization.languages); uno sin diccionario aquí no se ofrece.
export const SUPPORTED_LANGUAGES = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'it', label: 'Italiano' },
  { code: 'pt', label: 'Português' },
  { code: 'tr', label: 'Türkçe' },
]

export const SUPPORTED_CODES = SUPPORTED_LANGUAGES.map((item) => item.code)

/** "es_ES", "pt-BR", "fr" → "es", "pt", "fr". */
export const baseLanguage = (code) => String(code ?? '').trim().toLowerCase().split(/[_-]/)[0]

/** Nombre nativo de un idioma ("es_ES" → "Español"); el código si no está traducido. */
export function languageName(code) {
  const base = baseLanguage(code)
  return SUPPORTED_LANGUAGES.find((item) => item.code === base)?.label ?? code
}
