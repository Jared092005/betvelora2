// Campos de importe: solo números positivos.
// `type="number"` admite "-", "+" y la notación "e" (1e5); aquí se bloquean al teclear,
// se limpian si llegan pegados y se evita que la rueda del ratón cambie el valor.

const BLOCKED_KEYS = new Set(['-', '+', 'e', 'E'])

/** Quita signos y exponentes de un valor escrito o pegado ("-50" → "50"). */
export function sanitizeAmount(value) {
  return String(value ?? '').replace(/[-+eE]/g, '')
}

/**
 * Props para un `<input type="number">` de importe no negativo.
 * Uso: <input {...amountInputProps(setAmount)} value={amount} … />
 */
export function amountInputProps(onValue) {
  return {
    type: 'number',
    inputMode: 'decimal',
    min: 0,
    onKeyDown: (event) => {
      if (BLOCKED_KEYS.has(event.key)) event.preventDefault()
    },
    onChange: (event) => onValue(sanitizeAmount(event.target.value)),
    // Con el campo enfocado, la rueda del ratón sumaría o restaría al importe.
    onWheel: (event) => event.currentTarget.blur(),
  }
}
