// Campos dinámicos de los métodos de pago (`PaymentMethod.fields[]`).
//
// Copia de las reglas del frontend oficial (frontend/src/shared/lib/payment-fields.js),
// que a su vez reflejan el validador del backend (PaymentFieldValidator). El servidor
// es quien manda; esto sirve para avisar campo a campo antes de enviar y para que el
// cuerpo salga ya en el formato que espera la pasarela (p. ej. teléfono "34 641624057").
// Los mensajes son textos fuente en inglés: se traducen con t() al pintarlos.

/** Teléfono de alp-pay: "<prefijo> <número>", máx. 18 caracteres. */
export const PHONE_PATTERN = /^[0-9]{1,3} [0-9]{4,14}$/
export const PHONE_MAX = 18

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const digitsOnly = (value) => String(value ?? '').replace(/\D+/g, '')

/** Prefijos permitidos de un campo teléfono (opciones { value, label, country } o texto). */
export function phonePrefixes(field) {
  const list = Array.isArray(field?.prefixes) ? field.prefixes : []
  return [
    ...new Set(
      list.map((prefix) => (typeof prefix === 'object' ? String(prefix.value ?? '') : String(prefix))).filter(Boolean),
    ),
  ]
}

/** Prefijo inicial: el indicado, o el del país elegido en el campo `prefix_from`. */
export function defaultPhonePrefix(field, values = {}) {
  if (field?.default_prefix) return String(field.default_prefix)
  const from = field?.prefix_from ? String(values[field.prefix_from] ?? '').toUpperCase() : ''

  if (from && Array.isArray(field?.prefixes)) {
    const hit = field.prefixes.find(
      (prefix) => typeof prefix === 'object' && String(prefix.country ?? '').toUpperCase() === from,
    )
    if (hit) return String(hit.value)
  }

  return ''
}

/** "PREFIJO NÚMERO" → { prefix, number }. */
export function splitPhone(value) {
  const text = String(value ?? '')
  const index = text.indexOf(' ')
  return index < 0 ? { prefix: '', number: text } : { prefix: text.slice(0, index), number: text.slice(index + 1) }
}

export function composePhone(prefix, number) {
  return `${prefix ?? ''} ${digitsOnly(number)}`
}

/** Mismas reglas que el backend: quita '+', '00' y separadores; separa el prefijo conocido. */
export function normalizePhone(raw, allowed, defaultPrefix) {
  let text = String(raw ?? '').trim().replace(/[().\-/]+/g, ' ').replace(/\s+/g, ' ').trim()
  const hadPlus = text.startsWith('+')
  text = text.replace(/^[+\s]+/, '')
  if (!hadPlus && text.startsWith('00')) text = text.slice(2)
  if (!text || !/^[0-9 ]+$/.test(text)) return null

  const codes = [...(allowed || [])].sort((a, b) => b.length - a.length)
  const parts = text.split(' ')
  let code = null
  let rest = ''

  if (parts.length > 1 && codes.includes(parts[0])) {
    code = parts[0]
    rest = parts.slice(1).join('')
  } else {
    const digits = text.replace(/ /g, '')
    const hit = codes.find((candidate) => digits.startsWith(candidate) && digits.length > candidate.length)

    if (hit) {
      code = hit
      rest = digits.slice(hit.length)
    } else if (defaultPrefix && codes.includes(String(defaultPrefix))) {
      code = String(defaultPrefix)
      rest = digits
    }
  }

  if (code === null) return null
  const phone = `${code} ${rest}`
  return phone.length <= PHONE_MAX && PHONE_PATTERN.test(phone) ? phone : null
}

/** Opciones de un select/país, filtradas por `filter_by` (p. ej. tipo de documento según país). */
export function fieldOptions(field, values = {}) {
  const options = Array.isArray(field?.options) ? field.options : []
  if (!field?.filter_by) return options
  const reference = String(values[field.filter_by] ?? '').toUpperCase()
  if (!reference) return options
  return options.filter((option) => !option.country || String(option.country).toUpperCase() === reference)
}

function phoneValue(field, raw, values) {
  const { prefix, number } = splitPhone(raw)
  if (!String(number).trim()) return ''
  const typed = prefix ? `${prefix} ${number}` : number
  return normalizePhone(typed, phonePrefixes(field), defaultPhonePrefix(field, values))
}

/** Valor normalizado de un campo ('' = vacío, null = presente pero inválido). */
export function normalizeValue(field, raw, values = {}) {
  if (field.type === 'phone') return phoneValue(field, raw, values)
  if (field.type === 'card_number') return digitsOnly(raw)

  if (field.type === 'card_expiry') {
    const expiry = parseExpiry(raw)
    if (expiry) return `${expiry.month}/${expiry.year.slice(-2)}`
    return String(raw ?? '').trim() === '' ? '' : null
  }

  if (field.type === 'boolean') return raw

  let value = String(raw ?? '').trim()
  if (value === '') return ''
  if (field.type === 'country') value = value.toUpperCase()
  if (field.normalize === 'upper') value = value.toUpperCase()
  if (field.normalize === 'digits') value = digitsOnly(value)
  if (field.normalize === 'compact') value = value.replace(/[\s.\-/]+/g, '')
  if (field.normalize === 'compact_upper') value = value.replace(/[\s.\-/]+/g, '').toUpperCase()
  return value
}

/** Error de un campo (texto fuente en inglés) o null. */
export function validateField(field, raw, values = {}) {
  const value = normalizeValue(field, raw, values)
  if (value === '' || value === undefined || value === false) {
    return field.required ? 'This field is required' : null
  }

  switch (field.type) {
    case 'card_number':
      return value.length >= 13 && value.length <= 19 && luhn(value) ? null : 'Invalid card number'
    case 'card_expiry': {
      const expiry = parseExpiry(raw)
      if (!expiry) return 'Invalid expiry date (MM/YY)'
      return isFutureExpiry(expiry) ? null : 'The card has expired'
    }
    case 'phone':
      return value === null ? 'Enter the country prefix and the number' : null
    case 'email':
      return EMAIL_RE.test(value) && value.length <= 256 ? null : 'Invalid email address'
    case 'number':
      return Number.isFinite(Number(value)) ? null : 'Must be a number'
    case 'country':
    case 'select': {
      const options = fieldOptions(field, values)
      const known = options.some((option) => String(option.value).toUpperCase() === String(value).toUpperCase())
      if (!field.allow_custom && options.length && !known) return 'Invalid option'
      break
    }
    default:
  }

  if (typeof value === 'string') {
    if (field.min_length && value.length < field.min_length) return 'Too short'
    if (field.max_length && value.length > field.max_length) return 'Too long'

    if (field.pattern && field.type !== 'phone') {
      try {
        if (!new RegExp(field.pattern).test(value)) return 'Invalid format'
      } catch {
        // Patrón mal formado en el esquema: que lo valide el servidor.
      }
    }
  }

  return null
}

/** { campo: error } de todos los campos inválidos (objeto vacío = todo bien). */
export function validateFields(schema, values = {}) {
  const errors = {}

  ;(schema || []).forEach((field) => {
    const error = validateField(field, values[field.key], values)
    // Un teléfono opcional que no se puede normalizar se omite, no bloquea (igual que el servidor).
    const optionalPhone = field.type === 'phone' && !field.required && error !== 'This field is required'
    if (error && !optionalPhone) errors[field.key] = error
  })

  return errors
}

/** Cuerpo para la API: valores normalizados, sin vacíos ni teléfonos opcionales inválidos. */
export function preparePayload(schema, values = {}) {
  const payload = {}

  ;(schema || []).forEach((field) => {
    const value = normalizeValue(field, values[field.key], values)
    if (value === null || value === '' || value === undefined) return

    if (field.type === 'select' || field.type === 'country') {
      const hit = fieldOptions(field, values).find(
        (option) => String(option.value).toUpperCase() === String(value).toUpperCase(),
      )
      payload[field.key] = hit ? hit.value : value
      return
    }

    payload[field.key] = value
  })

  return payload
}

/** Valores por defecto que declara el esquema (`default`). */
export function defaultValues(schema) {
  const values = {}
  ;(schema || []).forEach((field) => {
    if (field.default !== undefined && field.default !== null) values[field.key] = field.default
  })
  return values
}

/* ---- Tarjeta escrita a mano (retirada a tarjeta sin tarjeta guardada) ---- */

/** Algoritmo de Luhn (mod 10). */
export function luhn(digits) {
  const text = String(digits ?? '')
  if (!/^\d+$/.test(text)) return false

  let sum = 0
  let double = false

  for (let index = text.length - 1; index >= 0; index -= 1) {
    let digit = Number(text[index])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }

  return sum % 10 === 0
}

/** "07/29", "0729", "7/2029" → { month: '07', year: '2029' } o null. */
export function parseExpiry(raw) {
  const match = String(raw ?? '').trim().match(/^(\d{1,2})\s*[/\- ]?\s*(\d{2}|\d{4})$/)
  if (!match) return null
  const month = Number(match[1])
  if (month < 1 || month > 12) return null
  const year = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2])
  return { month: String(month).padStart(2, '0'), year: String(year) }
}

/** Válida hasta el último día del mes de caducidad (y no absurdamente lejos). */
export function isFutureExpiry({ month, year }, now = new Date()) {
  const current = now.getFullYear() * 12 + (now.getMonth() + 1)
  const expiry = Number(year) * 12 + Number(month)
  return expiry >= current && expiry <= current + 20 * 12
}

/** Número de tarjeta tal como se escribe: solo dígitos (máx. 19), en grupos de 4. */
export function formatCardNumber(raw) {
  return digitsOnly(raw).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')
}

/** Caducidad tal como se escribe: "MM/YY" con la barra puesta sola. */
export function formatExpiryInput(raw, previous = '') {
  let digits = digitsOnly(raw).slice(0, 4)
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`
  if (String(previous).endsWith('/') && String(raw).length < String(previous).length) return digits.slice(0, 1)
  return digits.length >= 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

/** Si el método permite escribir la tarjeta (campos marcados `card_entry`). */
export function hasCardEntry(schema) {
  return (schema || []).some((field) => field.card_entry)
}

/**
 * Esquema para una retirada a tarjeta: los campos `card_entry` (tarjeta escrita y sus
 * datos) solo si el jugador no tiene una tarjeta activa guardada; entonces número,
 * caducidad y titular pasan a ser obligatorios.
 */
export function withdrawalSchema(schema, cardEntry) {
  return (schema || [])
    .filter((field) => cardEntry || !field.card_entry)
    .map((field) =>
      cardEntry && ['card_number', 'card_expiry', 'cardholder_name'].includes(field.key)
        ? { ...field, required: true }
        : field,
    )
}

/** Tarjeta para el resumen de confirmación: nunca más de los 6 primeros y 4 últimos dígitos. */
export function maskedCard(schema, values, cards) {
  const typed = (schema || []).find((field) => field.type === 'card_number')
  const digits = typed ? digitsOnly(values?.[typed.key]) : ''
  if (digits.length >= 10) return `${digits.slice(0, 6)}******${digits.slice(-4)}`
  if (cards?.active?.pan_display) return `•••• ${cards.active.pan_display}`
  return null
}

/**
 * Comisión: NUNCA se calcula aquí si el método no la declara, para no contradecir
 * lo que cobra el servidor. Devuelve null cuando el método no trae comisión.
 */
export function methodFee(method, amount) {
  if (!method || !(amount > 0)) return null

  const flat = method.fee ?? method.fee_fixed ?? method.commission ?? null
  const percent = method.fee_percent ?? method.fee_percentage ?? method.commission_percent ?? null
  if (flat == null && percent == null) return null

  const value = (Number(flat) || 0) + (amount * (Number(percent) || 0)) / 100
  return Number.isFinite(value) ? value : null
}
