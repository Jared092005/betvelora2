/** Código ISO de la moneda del perfil: la API puede enviarla como objeto ({ Code }) o como texto. */
export function currencyCode(currency) {
  if (!currency) return ''
  if (typeof currency === 'string') return currency
  return currency.Code ?? currency.code ?? ''
}

/** Decimales de la moneda según la API (`Currency.DecimalCount`); 2 si no los indica. */
export function currencyDecimals(currency) {
  const decimals = Number(typeof currency === 'object' ? currency?.DecimalCount : undefined)
  return Number.isInteger(decimals) && decimals >= 0 && decimals <= 8 ? decimals : 2
}

/** Importe con su moneda, p. ej. "1.234,50 €". Sin moneda conocida, solo el número. */
export function formatMoney(amount, currency, locale = 'es') {
  const value = Number(amount)
  const safeValue = Number.isFinite(value) ? value : 0
  const code = currencyCode(currency)
  const decimals = currencyDecimals(currency)
  const digits = { minimumFractionDigits: decimals, maximumFractionDigits: decimals }

  if (code) {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: code, ...digits }).format(safeValue)
    } catch {
      // Código no reconocido por Intl (p. ej. una cripto): se muestra tal cual.
      return `${new Intl.NumberFormat(locale, digits).format(safeValue)} ${code}`
    }
  }

  return new Intl.NumberFormat(locale, digits).format(safeValue)
}

/** Símbolo de la moneda (p. ej. "€", "US$", "USDT") para etiquetas de importes. */
export function currencySymbol(currency, locale = 'es') {
  const code = currencyCode(currency)
  if (!code) return ''

  try {
    const part = new Intl.NumberFormat(locale, { style: 'currency', currency: code })
      .formatToParts(0)
      .find((item) => item.type === 'currency')
    return part?.value ?? code
  } catch {
    return code
  }
}
