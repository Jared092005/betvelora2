import { useMemo, useState } from 'react'

import { countryOptions } from '../../config/countries'
import { useLanguage } from '../../i18n/LanguageContext'
import { amountInputProps } from '../../utils/numberInput'
import {
  composePhone,
  defaultPhonePrefix,
  fieldOptions,
  formatCardNumber,
  formatExpiryInput,
  splitPhone,
  validateField,
} from '../../utils/paymentFields'
import { errorClass, fieldLabelClass, hintClass, inputClass, invalidInputClass } from './styles'

// Campos que ocupan toda la fila en la rejilla de dos columnas.
const WIDE_TYPES = new Set(['phone', 'textarea', 'card_token', 'card_number', 'boolean', 'crypto_select'])

/**
 * Pinta los campos que declara un método de pago (`fields[]`), cada uno con su control:
 * phone (prefijo + número), country, select (o autocompletar con `allow_custom`),
 * card_number, card_expiry, crypto_select, card_token (`cardSlot`), textarea, boolean,
 * email, number, date y texto. Los errores salen de utils/paymentFields.js.
 */
function PaymentFields({ schema = [], values, onChange, errors = {}, idPrefix, currencies = [], cardSlot = null, disabled }) {
  const { t, language } = useLanguage()
  const [touched, setTouched] = useState({})
  const countries = useMemo(() => countryOptions(language), [language])

  const touch = (key) => setTouched((current) => (current[key] ? current : { ...current, [key]: true }))
  const shownError = (field) =>
    errors[field.key] || (touched[field.key] ? validateField(field, values[field.key], values) : null)

  const set = (key, value) => {
    const next = { ...values, [key]: value }

    // Si cambia un campo del que dependen otros (p. ej. país → tipo de documento),
    // se vacían los valores que ya no son válidos.
    schema.forEach((field) => {
      if (field.filter_by !== key || !next[field.key]) return
      if (!fieldOptions(field, next).some((option) => option.value === next[field.key])) next[field.key] = ''
    })

    onChange(next)
  }

  const renderControl = (field) => {
    const id = `${idPrefix}-${field.key}`
    const value = values[field.key] ?? ''
    const className = `${inputClass} ${shownError(field) ? invalidInputClass : ''}`
    const common = {
      id,
      disabled,
      required: field.required,
      'aria-invalid': Boolean(shownError(field)),
      'aria-describedby': `${id}-help`,
      onBlur: () => touch(field.key),
    }

    switch (field.type) {
      case 'phone': {
        const { prefix, number } = splitPhone(value)
        const shownPrefix = prefix || defaultPhonePrefix(field, values)
        const prefixes = Array.isArray(field.prefixes) ? field.prefixes : []

        return (
          <div className="flex gap-2">
            <select
              aria-label={t('Country prefix')}
              disabled={disabled}
              value={shownPrefix}
              onChange={(event) => set(field.key, composePhone(event.target.value, number))}
              className={`${className} w-32 shrink-0 cursor-pointer`}
            >
              <option value="">+ …</option>
              {prefixes.map((item) => {
                const option = typeof item === 'object' ? item : { value: String(item), label: `+${item}` }
                return (
                  <option key={`${option.country || ''}-${option.value}`} value={option.value}>
                    {option.label}
                  </option>
                )
              })}
            </select>
            <input
              {...common}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="612345678"
              value={number}
              onChange={(event) => {
                const raw = event.target.value
                // Un número internacional pegado ("+34 641…") va entero: se separa al enviar.
                set(field.key, /^\s*(\+|00)/.test(raw) ? ` ${raw}` : composePhone(shownPrefix, raw))
              }}
              className={className}
            />
          </div>
        )
      }

      case 'country': {
        const schemaOptions = fieldOptions(field, values)
        const options = schemaOptions.length ? schemaOptions : countries

        return (
          <select
            {...common}
            value={value}
            onChange={(event) => set(field.key, event.target.value)}
            className={`${className} cursor-pointer`}
          >
            <option value="">{t('Select country')}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        )
      }

      case 'select': {
        const options = fieldOptions(field, values)

        if (field.allow_custom) {
          const match = options.find((option) => option.value === value)

          return (
            <>
              <input
                {...common}
                type="text"
                autoComplete="off"
                list={`${id}-list`}
                maxLength={field.max_length || undefined}
                placeholder={t('Type the bank name or code')}
                value={value}
                onChange={(event) => {
                  const raw = event.target.value
                  const hit = options.find((option) => option.label === raw)
                  set(field.key, hit ? hit.value : raw)
                }}
                className={className}
              />
              <datalist id={`${id}-list`}>
                {options.map((option) => (
                  <option key={`${option.country || ''}-${option.value}`} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </datalist>
              {match && <span className={hintClass}>{match.label}</span>}
            </>
          )
        }

        return (
          <select
            {...common}
            value={value}
            onChange={(event) => set(field.key, event.target.value)}
            className={`${className} cursor-pointer`}
          >
            <option value="">—</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        )
      }

      case 'card_number':
        return (
          <input
            {...common}
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            autoCorrect="off"
            spellCheck={false}
            placeholder="•••• •••• •••• ••••"
            maxLength={23}
            value={formatCardNumber(value)}
            onChange={(event) => set(field.key, formatCardNumber(event.target.value).replace(/ /g, ''))}
            className={className}
          />
        )

      case 'card_expiry':
        return (
          <input
            {...common}
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder={t('MM/YY')}
            maxLength={5}
            value={value}
            onChange={(event) => set(field.key, formatExpiryInput(event.target.value, value))}
            className={`${className} max-w-32`}
          />
        )

      case 'crypto_select':
        return (
          <select
            {...common}
            value={value}
            onChange={(event) => set(field.key, event.target.value)}
            className={`${className} cursor-pointer`}
          >
            <option value="">—</option>
            {currencies.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.name ? `${currency.name} (${currency.code})` : currency.code}
              </option>
            ))}
          </select>
        )

      case 'card_token':
        return cardSlot ?? (
          <p className={hintClass}>{t('No saved card yet: make a card deposit first, then you can withdraw to that card.')}</p>
        )

      case 'textarea':
        return (
          <textarea
            {...common}
            rows={2}
            autoComplete="off"
            maxLength={field.max_length || undefined}
            value={value}
            onChange={(event) => set(field.key, event.target.value)}
            className={className}
          />
        )

      case 'boolean':
        return (
          <label className="flex cursor-pointer items-start gap-2 text-xs text-zinc-300">
            <input
              {...common}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(event) => set(field.key, event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-velora-black accent-velora-red"
            />
            <span>{field.label}</span>
          </label>
        )

      case 'number':
        return (
          <input
            {...common}
            {...amountInputProps((next) => set(field.key, next))}
            autoComplete="off"
            maxLength={field.max_length || undefined}
            value={value}
            className={className}
          />
        )

      default:
        return (
          <input
            {...common}
            type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'date' ? 'date' : 'text'}
            inputMode={field.type === 'number' ? 'decimal' : undefined}
            autoComplete={field.autocomplete || 'off'}
            maxLength={field.max_length || undefined}
            value={value}
            onChange={(event) => set(field.key, event.target.value)}
            className={className}
          />
        )
    }
  }

  const hasTypedCard = schema.some((field) => field.type === 'card_number')

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {schema.map((field) => {
        const id = `${idPrefix}-${field.key}`
        const error = shownError(field)

        return (
          <div key={field.key} className={WIDE_TYPES.has(field.type) ? 'sm:col-span-2' : ''}>
            {field.type !== 'boolean' && (
              <label htmlFor={id} className={fieldLabelClass}>
                {field.label}
                {field.required && <span className="text-casino-scarlet"> *</span>}
              </label>
            )}
            {renderControl(field)}
            <span id={`${id}-help`}>
              {error ? (
                <span className={errorClass} role="alert">
                  {t(error)}
                </span>
              ) : (
                field.hint && <span className={hintClass}>{field.hint}</span>
              )}
            </span>
          </div>
        )
      })}

      {hasTypedCard && (
        <p className="text-[11px] leading-relaxed text-zinc-500 sm:col-span-2">
          <i className="fa-solid fa-lock mr-1.5" aria-hidden="true" />
          {t('Card details are sent securely to the payment processor and are not stored.')}
        </p>
      )}
    </div>
  )
}

export default PaymentFields
