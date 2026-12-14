/** Código ISO de la moneda del perfil: la API puede enviarla como objeto ({ Code }) o como texto. */
export function currencyCode(currency) {
  if (!currency) return ''
  if (typeof currency === 'string') return currency
  return currency.Code ?? currency.code ?? ''
}

/** Importe con su moneda, p. ej. "1.234,50 €". Sin moneda conocida, solo el número. */
export function formatMoney(amount, currency, locale = 'es') {
  const value = Number(amount)
  const safeValue = Number.isFinite(value) ? value : 0
  const code = currencyCode(currency)

  if (code) {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: code }).format(safeValue)
    } catch {
      // Código no reconocido por Intl (p. ej. una cripto): se muestra tal cual.
      return `${safeValue.toFixed(2)} ${code}`
    }
  }

  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeValue)
}
