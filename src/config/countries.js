// Países para los formularios del cajero cuando el método no trae su propia lista.
// Mismos códigos ISO 3166-1 alfa-2 que el frontend oficial (LatAm + Europa y lo más
// habitual); el nombre se genera en el idioma activo con Intl.DisplayNames.
export const COUNTRY_CODES = [
  'DE', 'SA', 'DZ', 'AR', 'AU', 'AT', 'BD', 'BO', 'BR', 'BG', 'BE', 'CA', 'CL', 'CN', 'CO', 'KR',
  'CR', 'HR', 'CU', 'DK', 'EC', 'EG', 'SV', 'AE', 'SK', 'ES', 'US', 'PH', 'FI', 'FR', 'GR', 'GT',
  'HN', 'HU', 'IN', 'ID', 'IE', 'IL', 'IT', 'JP', 'KE', 'MY', 'MA', 'MX', 'NI', 'NG', 'NO', 'NZ',
  'PK', 'PA', 'PY', 'NL', 'PE', 'PL', 'PT', 'PR', 'GB', 'CZ', 'DO', 'RO', 'RU', 'RS', 'SG', 'ZA',
  'SE', 'CH', 'TH', 'TR', 'TN', 'UA', 'UY', 'VE', 'VN',
]

/** [{ value: 'ES', label: 'España' }, …] ordenados por nombre en `language`. */
export function countryOptions(language = 'es') {
  let names = null

  try {
    names = new Intl.DisplayNames([language], { type: 'region' })
  } catch {
    names = null
  }

  return COUNTRY_CODES.map((code) => ({ value: code, label: names?.of(code) ?? code })).sort((a, b) =>
    a.label.localeCompare(b.label, language),
  )
}
