import { formatMoney } from './money'

// Textos de la pantalla Otros (moneda, monederos y conversiones), con los mismos
// códigos estables que frontend/ (template-v1/lib/locale.js).

/** { reason_code, message, … } de un rechazo de la API, o null (red, error inesperado). */
export function conversionRefusal(error) {
  const body = error?.data?.message
  return body && typeof body === 'object' && body.reason_code ? body : null
}

/** "2026-11-12 18:00:00" (hora del servidor, sin zona) → "12/11 18:00", sin pasar por Date. */
function shortDate(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/)
  return match ? `${match[3]}/${match[2]} ${match[4]}:${match[5]}` : ''
}

/**
 * Una línea por cada motivo que impide cambiar de moneda (`can_switch` o un 409),
 * en el idioma del jugador. Un código desconocido usa el texto del servidor.
 */
export function describeSwitchBlock(block, currency, t, language) {
  if (!block || !block.blocked) return []
  const list = Array.isArray(block.blockers) && block.blockers.length ? block.blockers : [block]

  return list.map((blocker) => {
    const amount =
      blocker.remaining !== undefined && blocker.remaining !== null && Number(blocker.remaining) > 0
        ? formatMoney(blocker.remaining, currency, language)
        : null
    const date = shortDate(blocker.until)

    switch (blocker.reason_code) {
      case 'BONUS_ACTIVE':
        if (amount && date) return t('You have an active bonus: {amount} left to wager, or wait until it expires on {date}.', { amount, date })
        if (amount) return t('You have an active bonus: {amount} left to wager.', { amount })
        if (date) return t('You have an active bonus until {date}.', { date })
        return t('You have an active bonus. Complete its wagering to change currency.')
      case 'FIDO_LOCKED':
        return amount
          ? t('Part of your balance is locked credit: {amount} left to play through.', { amount })
          : t('Part of your balance is locked credit. It must be played through before changing currency.')
      case 'WITHDRAWAL_PENDING':
        return t('You have a withdrawal pending review. You can change currency once it is processed.')
      case 'DEPOSIT_PENDING':
        return t('You have a deposit being processed. You can change currency once it is confirmed.')
      case 'GAME_ROUND_OPEN':
        return t('You have a game round in progress. Finish it to change currency.')
      case 'GAME_SESSION_OPEN':
        return date
          ? t('You have a game open. Close it or wait until {date} to change currency.', { date })
          : t('You have a game open. Close it to change currency.')
      default:
        return blocker.message || t('Currency change is not available right now.')
    }
  })
}

const CONVERSION_ERRORS = {
  RATE_CHANGED: 'The exchange rate changed. Review the new conversion before confirming.',
  BALANCE_CHANGED: 'Your balance changed. Review the conversion again.',
  INSUFFICIENT_BALANCE: 'Insufficient balance for this conversion.',
  NOTHING_TO_CONVERT: 'This wallet is empty: there is nothing to convert.',
  AMOUNT_TOO_SMALL: 'The amount is too small to convert.',
  NO_RATE: 'There is no exchange rate for this currency right now.',
  IDEMPOTENCY_KEY_REUSED: 'This conversion was already submitted. Refresh and try again.',
  SAME_CURRENCY: 'Choose two different currencies.',
  INVALID_AMOUNT: 'Enter a valid amount.',
  WALLET_NOT_FOUND: 'That option is not available for your account.',
  UNKNOWN_CURRENCY: 'That option is not available for your account.',
  INVALID_CURRENCY: 'That option is not available for your account.',
  INTERNAL_ERROR: 'The conversion could not be completed. Nothing was changed.',
}

/** Texto para el jugador de una conversión rechazada. */
export function describeConversionError(error, currency, t, language) {
  const refusal = conversionRefusal(error)

  if (!refusal) {
    if (error?.status === 401) return t('Your session has expired. Please log in again.')
    return t('The conversion could not be completed. Nothing was changed.')
  }

  if (refusal.reason_code === 'WALLET_FROZEN') {
    return t('The {currency} wallet is not available: its balance is frozen. Contact support.', {
      currency: refusal.currency || currency || '',
    })
  }
  if (CONVERSION_ERRORS[refusal.reason_code]) return t(CONVERSION_ERRORS[refusal.reason_code])

  // Lo que impide cambiar de moneda (bono activo, operaciones pendientes, partida abierta…).
  const lines = describeSwitchBlock({ blocked: true, ...refusal, blockers: refusal.blockers || [refusal] }, currency, t, language)
  return lines.join(' ') || refusal.message || t('An unexpected error occurred.')
}

/** Error al guardar la moneda o el idioma de la cuenta. */
export function describeLocaleError(error, t) {
  if (error?.status === 422) return t('That option is not available for your account.')
  if (error?.status === 401 || error?.status === 403) return t('Your session has expired. Please log in again.')
  return typeof error?.data?.message === 'string' && error.data.message ? error.data.message : t('An unexpected error occurred.')
}

/** Tipo de cambio como "1 TRY = 0.017755 EUR": dígitos suficientes para comprobarlo. */
export function rateLine(quote, field = 'rate') {
  if (!quote) return ''
  const rate = Number(quote[field])
  const digits = rate >= 100 ? 2 : rate >= 1 ? 4 : 6
  return `1 ${quote.from} = ${rate.toFixed(digits)} ${quote.to}`
}
