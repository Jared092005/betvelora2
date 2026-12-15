import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { submitPayment } from '../../api/cashier'
import { useAuth } from '../../auth/AuthContext'
import { useBalance } from '../../hooks/useBalance'
import { useCashierMethods } from '../../hooks/useCashierMethods'
import { useLanguage } from '../../i18n/LanguageContext'
import { currencySymbol } from '../../utils/money'
import { amountInputProps } from '../../utils/numberInput'
import {
  defaultValues,
  hasCardEntry,
  maskedCard,
  methodFee,
  preparePayload,
  validateFields,
  withdrawalSchema,
} from '../../utils/paymentFields'
import FormAlert from '../auth/FormAlert'
import LoadingSpinner from '../spinners/LoadingSpinner'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useToast } from '../ui/ToastContext'
import PaymentFields from './PaymentFields'
import PayoutCard from './PayoutCard'
import { cardClass, errorClass, hintClass, inputClass, invalidInputClass, sectionTitleClass } from './styles'

// Atajos de importe. Solo presentación: el servidor valida el importe igualmente.
const QUICK_AMOUNTS = [10, 25, 50, 100, 250, 500]
// Tras un DUPLICATE_REQUEST el servidor rechaza la misma petición durante unos segundos.
const DUPLICATE_WAIT_MS = 5000

const COPY = {
  deposit: {
    methodTitle: 'Payment Method',
    submit: 'Deposit',
    confirmTitle: 'Confirm deposit',
    confirmVerb: 'You are about to deposit',
    totalLabel: 'Total',
    unavailableCode: 'DEPOSIT_CURRENCY_UNAVAILABLE',
    unavailableText: 'Deposits are not available in your currency.',
    helpText: 'Need help with your deposit? Contact support and we will get back to you.',
    legalText: 'Deposits are credited once the payment is confirmed. Amounts and limits are set by the operator.',
  },
  withdrawal: {
    methodTitle: 'Withdrawal Method',
    submit: 'Request withdrawal',
    confirmTitle: 'Confirm withdrawal',
    confirmVerb: 'You are about to withdraw',
    totalLabel: 'You receive',
    unavailableCode: 'WITHDRAWAL_CURRENCY_UNAVAILABLE',
    unavailableText: 'Withdrawals are not available in your currency.',
    helpText: 'Withdrawals are reviewed before they are paid out. Contact support if you need help.',
    legalText: 'Account verification may be required before a withdrawal is approved. Limits are set by the operator.',
  },
}

// Mensaje por código de error estable del backend (App\Payments\PaymentError).
const ERROR_MESSAGES = {
  DEPOSIT_METHOD_CURRENCY: 'This payment method does not accept your currency. Choose another method.',
  DEPOSIT_CURRENCY_UNAVAILABLE: 'Deposits are not available in your currency.',
  PAYOUT_PROVIDER_FORBIDDEN: 'The payment processor denied the withdrawal. Contact support; do not retry.',
  PAYOUT_PROVIDER_REJECTED: 'The payment processor rejected the withdrawal. Check your details or use another method.',
  PAYOUT_PROVIDER_UNAVAILABLE:
    'The payment processor did not answer. Your balance stays on hold until the processor confirms the withdrawal; do not submit it again.',
  CARD_INVALID: 'The card details are not valid. Check them and submit again.',
  DUPLICATE_REQUEST: 'This same withdrawal was just submitted. Wait a few seconds before retrying.',
  INSUFFICIENT_BALANCE: 'Insufficient balance for this withdrawal.',
  WITHDRAWAL_CURRENCY_UNAVAILABLE: 'Withdrawals are not available in your currency.',
  WITHDRAWAL_METHOD_CURRENCY: 'This payment method does not pay out in your currency. Choose another method.',
}

// null si no hay valor: un límite ausente no puede convertirse en 0.
const toNumber = (value) => {
  if (value === null || value === undefined || String(value).trim() === '') return null
  const number = Number(String(value).replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

const prettyLabel = (key) => key.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())

/**
 * Formulario del cajero (depósito o retirada) a partir de los métodos que da la API.
 * `onCompleted` se llama tras una operación aceptada, para recargar el historial.
 */
function CashierForm({ kind, onCompleted }) {
  const { t, language } = useLanguage()
  const { user, refreshProfile } = useAuth()
  const toast = useToast()
  const balance = useBalance()
  const copy = COPY[kind]
  const { status: loadStatus, methods, availability, error: loadError, reload } = useCashierMethods(kind)

  const [chosenKey, setChosenKey] = useState('')
  const [values, setValues] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [amount, setAmount] = useState('')
  const [notice, setNotice] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [retryReady, setRetryReady] = useState(true)
  // Tarjetas del jugador (solo retiradas a tarjeta): null = aún sin datos.
  const [cardInfo, setCardInfo] = useState(null)
  const inFlightRef = useRef(false)
  const retryTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(retryTimerRef.current), [])

  const defaultMethod = methods.find((method) => method.currency_supported !== false) ?? methods[0] ?? null
  const selected = methods.find((method) => method.key === chosenKey) ?? defaultMethod
  const methodFields = useMemo(() => (Array.isArray(selected?.fields) ? selected.fields : []), [selected])

  // Retirada a tarjeta: con tarjeta activa se cobra en ella; sin ella, se escribe la tarjeta.
  const isWithdrawal = kind === 'withdrawal'
  const needsCard =
    isWithdrawal && (hasCardEntry(methodFields) || methodFields.some((field) => field.type === 'card_token'))
  const cardEntry = hasCardEntry(methodFields) && cardInfo !== null && !cardInfo.active
  const schema = isWithdrawal ? withdrawalSchema(methodFields, cardEntry) : methodFields
  const formValues = useMemo(() => ({ ...defaultValues(methodFields), ...values }), [methodFields, values])

  const symbol = currencySymbol(user?.Currency, language) || availability?.currency || ''
  const numericAmount = toNumber(amount)
  const validAmount = numericAmount !== null && numericAmount > 0
  const min = toNumber(selected?.min)
  const max = toNumber(selected?.max)
  const withdrawable = isWithdrawal ? toNumber(balance.withdrawable) : null

  let amountError = null
  if (validAmount && min !== null && numericAmount < min) amountError = `${t('Minimum')}: ${balance.format(min)}.`
  else if (validAmount && max !== null && numericAmount > max) amountError = `${t('Maximum')}: ${balance.format(max)}.`
  else if (validAmount && withdrawable !== null && numericAmount > withdrawable) {
    amountError = `${t('You can withdraw at most')} ${balance.format(withdrawable)}.`
  }

  const currencyBlocked = availability?.reason_code === copy.unavailableCode || availability?.available === false
  const methodCurrencyOff = selected?.currency_supported === false
  const cardsUnknown = needsCard && cardInfo === null

  const fee = methodFee(selected, validAmount ? numericAmount : 0)
  const total = validAmount ? (isWithdrawal ? numericAmount - (fee ?? 0) : numericAmount + (fee ?? 0)) : null

  const quickAmounts = QUICK_AMOUNTS.filter(
    (value) => (min === null || value >= min) && (max === null || value <= max),
  )

  const processingTime = selected?.processing_time ?? selected?.config?.processing_time ?? null
  const configEntries = selected?.config
    ? Object.entries(selected.config).filter(
        ([key, value]) =>
          !['instructions', 'logo', 'processing_time'].includes(key) &&
          value !== '' &&
          value !== null &&
          typeof value !== 'object',
      )
    : []

  const chooseMethod = (key) => {
    if (key === selected?.key) return
    setChosenKey(key)
    setValues({})
    setFieldErrors({})
    setNotice(null)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setNotice(null)

    if (!validAmount) {
      setNotice({ type: 'error', text: t('Enter a valid amount.') })
      return
    }

    const errors = validateFields(schema, formValues)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      setNotice({ type: 'error', text: t('Please review the highlighted fields.') })
      return
    }

    if (amountError) {
      setNotice({ type: 'error', text: amountError })
      return
    }

    setConfirmOpen(true)
  }

  const send = async () => {
    if (inFlightRef.current || !selected) return

    inFlightRef.current = true
    setConfirmOpen(false)
    setSubmitting(true)
    setNotice(null)

    try {
      const data = await submitPayment(kind, {
        amount: numericAmount,
        method: selected.key,
        ...preparePayload(schema, formValues),
      })

      // Pasarela externa: el pago se completa en la página del proveedor.
      if (data?.redirect_url) {
        setNotice({ type: 'info', text: t('Redirecting to the payment provider...') })
        window.location.assign(data.redirect_url)
        return
      }

      setAmount('')
      setValues({})
      setFieldErrors({})
      refreshProfile().catch(() => {})
      onCompleted?.()

      if (!isWithdrawal) {
        toast.success({
          title: t('Deposit requested'),
          message: t('It will be credited once the payment is confirmed.'),
          closeLabel: t('Close'),
        })
        return
      }

      const status = String(data?.status ?? '').toLowerCase()

      if (status === 'completed' || status === 'approved') {
        toast.success({ title: t('Withdrawal completed.'), closeLabel: t('Close') })
      } else {
        // El saldo se retiene al pedirla: hasta que no esté completada, está "en curso".
        toast.success({ title: t('Withdrawal requested'), closeLabel: t('Close') })
        setNotice({
          type: 'info',
          text: t('Withdrawal request received. Your balance stays frozen until the payment processor confirms it.'),
        })
      }
    } catch (error) {
      const code = error?.code

      if (!isWithdrawal && code === 'PAYMENT_START_UNCONFIRMED') {
        // El proveedor no confirmó el inicio: queda pendiente, no es un fallo.
        setNotice({
          type: 'info',
          text: t('We could not confirm that the payment started. If you were charged, it will show up as soon as the provider confirms it.'),
        })
        onCompleted?.()
        return
      }

      const text = (code && ERROR_MESSAGES[code] ? t(ERROR_MESSAGES[code]) : error?.message) || t('An unexpected error occurred.')
      // Reintentar solo se ofrece (nunca se hace solo) y solo si el servidor lo permite.
      const retryable = isWithdrawal && error?.data?.retryable === true

      window.clearTimeout(retryTimerRef.current)
      setRetryReady(code !== 'DUPLICATE_REQUEST')
      if (code === 'DUPLICATE_REQUEST') {
        retryTimerRef.current = window.setTimeout(() => setRetryReady(true), DUPLICATE_WAIT_MS)
      }

      setNotice({ type: 'error', text, retryable })
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  // Texto del diálogo de confirmación.
  const confirmParts = [`${t(copy.confirmVerb)} ${balance.format(numericAmount)} ${t('via')} ${selected?.name ?? ''}.`]
  if (isWithdrawal) {
    const card = maskedCard(schema, formValues, cardInfo)
    if (card) confirmParts.push(`${t('Card')}: ${card}.`)
    if (fee !== null) confirmParts.push(`${t('You receive')}: ${balance.format(total)}.`)
    const payout = selected?.payout_currency || formValues.payout_currency
    if (payout && balance.currency && String(payout).toUpperCase() !== balance.currency.toUpperCase()) {
      confirmParts.push(`${t('It will be paid out in')} ${String(payout).toUpperCase()}.`)
    }
  } else if (fee !== null) {
    confirmParts.push(`${t('Total')}: ${balance.format(total)}.`)
  }

  const payoutCardElement = needsCard ? <PayoutCard onChange={setCardInfo} /> : null
  const hasCardTokenField = schema.some((field) => field.type === 'card_token')
  const submitDisabled = submitting || currencyBlocked || methodCurrencyOff || cardsUnknown || Boolean(amountError)

  let formBody

  if (loadStatus === 'loading') {
    formBody = <LoadingSpinner label={t('Loading payment methods...')} className="min-h-[320px]" />
  } else if (loadStatus === 'error') {
    formBody = (
      <div className="space-y-4">
        <FormAlert>{loadError?.message || t('Could not load the payment methods. Please try again.')}</FormAlert>
        <button type="button" onClick={reload} className="account-btn-secondary">
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          {t('Try again')}
        </button>
      </div>
    )
  } else if (methods.length === 0) {
    formBody = <FormAlert type="info">{t('No payment methods available.')}</FormAlert>
  } else {
    formBody = (
      <form onSubmit={handleSubmit} noValidate className="space-y-7">
        {currencyBlocked && (
          <FormAlert type="info">
            {t(copy.unavailableText)}
            {Array.isArray(availability?.supported_currencies) && availability.supported_currencies.length > 0 && (
              <> {t('Supported currencies')}: {availability.supported_currencies.join(', ')}.</>
            )}
          </FormAlert>
        )}

        <div>
          <h2 className={`mb-3 ${sectionTitleClass}`}>{t(copy.methodTitle)}</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {methods.map((method) => {
              const active = method.key === selected?.key
              const offCurrency = method.currency_supported === false
              const limits = [
                method.min != null ? `${t('Min')}: ${balance.format(method.min)}` : null,
                method.max != null ? `${t('Max')}: ${balance.format(method.max)}` : null,
              ].filter(Boolean)

              return (
                <button
                  key={method.key}
                  type="button"
                  onClick={() => chooseMethod(method.key)}
                  aria-pressed={active}
                  disabled={submitting}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition disabled:cursor-not-allowed ${
                    active
                      ? 'border-casino-scarlet/70 bg-velora-charcoal'
                      : 'border-white/[0.08] bg-velora-charcoal hover:border-white/20'
                  } ${offCurrency ? 'opacity-60' : ''}`}
                >
                  {method.logo && (
                    <img src={method.logo} alt="" className="h-8 w-12 shrink-0 rounded object-contain" loading="lazy" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-velora-text">{method.name}</span>
                    {offCurrency ? (
                      <span className="mt-0.5 block text-[11px] text-amber-300">{t('Not available in your currency')}</span>
                    ) : (
                      limits.length > 0 && <span className="mt-0.5 block text-[11px] text-zinc-500">{limits.join(' · ')}</span>
                    )}
                  </span>
                  {active && <i className="fa-solid fa-circle-check text-casino-scarlet" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
          {methodCurrencyOff && (
            <p className={`${errorClass} mt-2`}>{t('This payment method does not accept your currency. Choose another method.')}</p>
          )}
        </div>

        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={`${kind}-amount`} className={sectionTitleClass}>
              {t('Amount')}
            </label>
            {(min !== null || max !== null) && (
              <span className="text-[11px] font-medium text-zinc-500">
                {[min !== null ? `${t('Min')}: ${balance.format(min)}` : null, max !== null ? `${t('Max')}: ${balance.format(max)}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </div>

          {quickAmounts.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {quickAmounts.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(String(value))}
                  aria-pressed={numericAmount === value}
                  disabled={submitting}
                  className={
                    numericAmount === value
                      ? 'cursor-pointer rounded-lg border border-casino-scarlet/60 bg-casino-scarlet/10 px-3 py-2 text-xs font-semibold text-casino-scarlet disabled:cursor-not-allowed'
                      : 'cursor-pointer rounded-lg border border-white/[0.08] bg-velora-charcoal px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-[#20222c] disabled:cursor-not-allowed'
                  }
                >
                  {value} {symbol}
                </button>
              ))}
            </div>
          )}

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-zinc-300">
              {t('Amount')} {symbol && `(${symbol})`}
            </span>
            <div className="relative">
              <input
                id={`${kind}-amount`}
                {...amountInputProps(setAmount)}
                min={min ?? 0}
                max={max ?? undefined}
                step="0.01"
                value={amount}
                placeholder={t('Amount')}
                disabled={submitting}
                aria-invalid={Boolean(amountError)}
                aria-describedby={`${kind}-amount-help`}
                className={`${inputClass} pr-14 ${amountError ? invalidInputClass : ''}`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-velora-muted">
                {symbol}
              </span>
            </div>
            <span id={`${kind}-amount-help`}>
              {amountError ? (
                <span className={errorClass} role="alert">
                  {amountError}
                </span>
              ) : (
                withdrawable !== null && (
                  <span className={hintClass}>
                    {t('Withdrawable balance')}: {balance.format(withdrawable)}
                  </span>
                )
              )}
            </span>
          </div>
        </div>

        {(configEntries.length > 0 || selected?.config?.instructions) && (
          <div className="rounded-xl border border-white/[0.08] bg-velora-black p-4 text-xs">
            <p className="mb-2 font-bold uppercase tracking-wider text-zinc-300">{t('Payment details')}</p>
            {configEntries.length > 0 && (
              <dl className="space-y-1">
                {configEntries.map(([key, value]) => (
                  <div key={key} className="flex flex-wrap gap-x-2">
                    <dt className="text-zinc-500">{prettyLabel(key)}:</dt>
                    <dd className="break-all font-semibold text-velora-text">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {selected?.config?.instructions && (
              <p className="mt-2 leading-relaxed text-velora-muted">{selected.config.instructions}</p>
            )}
          </div>
        )}

        {needsCard && !hasCardTokenField && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <h2 className={sectionTitleClass}>{t('Payout card')}</h2>
            {payoutCardElement}
          </div>
        )}

        {schema.length > 0 && (
          <div className="space-y-4 border-t border-white/[0.06] pt-3">
            <h2 className={sectionTitleClass}>{t('Your Details')}</h2>
            <PaymentFields
              key={selected?.key}
              schema={schema}
              values={formValues}
              onChange={(next) => {
                setValues(next)
                setFieldErrors({})
              }}
              errors={fieldErrors}
              idPrefix={`${kind}-${selected?.key}`}
              currencies={Array.isArray(selected?.currencies) ? selected.currencies : []}
              cardSlot={hasCardTokenField ? payoutCardElement : null}
              disabled={submitting}
            />
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-white/[0.07] bg-velora-black p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-velora-muted">{t('Amount')}</span>
            <span className="font-semibold tracking-wide text-velora-text">{validAmount ? balance.format(numericAmount) : '—'}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-velora-muted">{t('Fee')}</span>
            {fee !== null ? (
              <span className="font-semibold text-velora-text">{balance.format(fee)}</span>
            ) : (
              <span className="text-[11px] font-medium text-velora-muted">{t('Not applied by this method')}</span>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
            <span className="text-xs font-bold uppercase tracking-wider text-velora-text">{t(copy.totalLabel)}</span>
            <span className="text-base font-black tracking-wide text-casino-scarlet">{total !== null ? balance.format(total) : '—'}</span>
          </div>
        </div>

        {notice && (
          <div className="space-y-3">
            <FormAlert type={notice.type}>{notice.text}</FormAlert>
            {notice.retryable && (
              <button type="button" onClick={send} disabled={!retryReady || submitting} className="account-btn-secondary">
                <i className="fa-solid fa-rotate-right" aria-hidden="true" />
                {t('Try again')}
              </button>
            )}
          </div>
        )}

        <button type="submit" disabled={submitDisabled} className="account-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
          {submitting && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
          {submitting ? t('Processing...') : t(copy.submit)}
        </button>
      </form>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className={`${cardClass} p-5 lg:col-span-2 lg:p-7`}>{formBody}</section>

      <aside className="space-y-6">
        <div className={`${cardClass} p-5`}>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-velora-text">
            <i className="fa-regular fa-clock text-casino-scarlet" aria-hidden="true" />
            {t('Processing time')}
          </h3>
          <dl className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1">
              <dt className="font-medium text-velora-muted">{t('Method')}</dt>
              <dd className="text-right font-semibold text-zinc-200">{selected?.name ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1">
              <dt className="font-medium text-velora-muted">{t('Processing time')}</dt>
              <dd className="text-right font-semibold text-zinc-100">{processingTime ?? t('Confirmed by the operator')}</dd>
            </div>
            {min !== null && (
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1">
                <dt className="font-medium text-velora-muted">{t('Minimum')}</dt>
                <dd className="font-semibold text-zinc-100">{balance.format(min)}</dd>
              </div>
            )}
            {max !== null && (
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1">
                <dt className="font-medium text-velora-muted">{t('Maximum')}</dt>
                <dd className="font-semibold text-zinc-100">{balance.format(max)}</dd>
              </div>
            )}
          </dl>

          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <p className="text-xs leading-relaxed text-velora-muted">{t(copy.helpText)}</p>
            <Link
              to="/account/messages"
              className="mt-4 block w-full rounded-full border border-casino-scarlet/80 bg-casino-scarlet/[0.04] px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-casino-scarlet transition hover:bg-casino-scarlet/[0.12] hover:text-velora-text"
            >
              {t('Contact support')}
            </Link>
            <p className="mt-5 text-[11px] leading-normal text-zinc-500">{t(copy.legalText)}</p>
          </div>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmOpen}
        title={t(copy.confirmTitle)}
        description={confirmParts.join(' ')}
        cancelLabel={t('Cancel')}
        confirmLabel={t(copy.confirmTitle)}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={send}
      />
    </div>
  )
}

export default CashierForm
