import { useEffect, useRef, useState } from 'react'

import { executeConversion, executeSwitchConvert, idempotencyKey, previewConversion } from '../../api/locale'
import { useAuth } from '../../auth/AuthContext'
import { usePlayerLocale } from '../../hooks/usePlayerLocale'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatMoney } from '../../utils/money'
import { conversionRefusal, describeConversionError } from '../../utils/locale'
import { amountInputProps } from '../../utils/numberInput'
import FormAlert from '../auth/FormAlert'
import { fieldLabelClass, hintClass, inputClass } from '../cashier/styles'
import LoadingSpinner from '../spinners/LoadingSpinner'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useToast } from '../ui/ToastContext'
import ConversionQuote from './ConversionQuote'

// Espera tras la última tecla antes de pedir el presupuesto.
const PREVIEW_DELAY_MS = 350

/**
 * Conversor entre monederos (puerto de WalletConverter de frontend/): monedero de
 * origen → moneda de destino, un importe o todo. El presupuesto (tipo de cambio del
 * momento y resultado) lo calcula el servidor; al confirmar se ejecuta EXACTAMENTE ese
 * importe con ese tipo y una clave de idempotencia, así que un doble clic o un
 * reintento mueven el dinero una sola vez. Si el tipo cambió entretanto, el servidor
 * responde RATE_CHANGED con el presupuesto nuevo y el diálogo pide confirmarlo.
 *
 * Solo se ofrecen monederos disponibles con saldo; los congelados se listan aparte.
 */
function WalletConverter({ initialFrom = '' }) {
  const { t, language } = useLanguage()
  const { refreshProfile } = useAuth()
  const toast = useToast()
  const { locale, error: loadError, reload } = usePlayerLocale()

  const [fromChoice, setFromChoice] = useState(initialFrom)
  const [toChoice, setToChoice] = useState('')
  const [amount, setAmount] = useState('')
  const [all, setAll] = useState(false)
  // Cambia tras cada conversión: obliga a pedir un presupuesto nuevo aunque los campos coincidan.
  const [round, setRound] = useState(0)
  const [preview, setPreview] = useState({ key: null, quote: null, error: '' })
  const [dialogQuote, setDialogQuote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const keyRef = useRef(null)

  const money = (value, code) => formatMoney(value, code, language)
  const wallets = Array.isArray(locale?.currency?.wallets) ? locale.currency.wallets : []
  const available = Array.isArray(locale?.currency?.allowed) ? locale.currency.allowed : []
  const sources = wallets.filter((wallet) => wallet.enabled !== false && available.includes(wallet.currency) && Number(wallet.balance) > 0)
  const frozen = wallets.filter((wallet) => wallet.enabled === false || !available.includes(wallet.currency))

  // Valores por defecto razonables (y si el elegido desaparece tras una conversión).
  const from = sources.some((wallet) => wallet.currency === fromChoice) ? fromChoice : (sources[0]?.currency ?? '')
  const targets = available.filter((code) => code !== from)
  const to = targets.includes(toChoice) ? toChoice : (targets[0] ?? '')
  const source = wallets.find((wallet) => wallet.currency === from) ?? null

  const numeric = Number.parseFloat(String(amount).replace(',', '.'))
  const amountValid = all || (Number.isFinite(numeric) && numeric > 0)
  const previewKey = from && to && amountValid ? `${from}|${to}|${all ? 'all' : numeric}|${round}` : null
  const current = preview.key === previewKey ? preview : null
  const quote = current?.quote ?? null
  const previewing = Boolean(previewKey) && !current

  // Presupuesto en vivo: se vuelve a pedir (con espera) al cambiar cualquier campo.
  useEffect(() => {
    if (!previewKey) return undefined

    let alive = true
    const timer = window.setTimeout(() => {
      previewConversion(from, to, all ? 'all' : numeric)
        .then((result) => {
          if (alive) setPreview({ key: previewKey, quote: result, error: '' })
        })
        .catch((error) => {
          if (alive) setPreview({ key: previewKey, quote: null, error: describeConversionError(error, from, t, language) })
        })
    }, PREVIEW_DELAY_MS)

    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [previewKey]) // eslint-disable-line react-hooks/exhaustive-deps -- previewKey ya resume from/to/importe

  // El dinero sale del monedero ACTIVO: el diálogo ofrece cambiar también de moneda
  // (conversión + cambio en una sola operación del servidor); "Solo convertir" no cambia.
  const switchFirst = Boolean(dialogQuote) && dialogQuote.from === locale?.currency?.current
  const opensWallet = Boolean(dialogQuote) && !wallets.some((wallet) => wallet.currency === dialogQuote.to)

  const openConfirm = (event) => {
    event.preventDefault()
    if (!quote) return
    keyRef.current = idempotencyKey() // una clave por presupuesto confirmado
    setDialogError('')
    setDialogQuote(quote)
  }

  const execute = async (withSwitch) => {
    if (busy || !dialogQuote) return
    setBusy(true)
    setDialogError('')

    try {
      if (withSwitch) {
        // Clave propia: la conversión simple pudo intentarse ya con keyRef.
        const result = await executeSwitchConvert(
          dialogQuote.to,
          dialogQuote,
          idempotencyKey(),
          dialogQuote.all ? null : dialogQuote.amount,
        )
        toast.success({
          title: t('Currency changed and balance converted: {result}.', {
            result: money(result?.conversion?.result ?? 0, dialogQuote.to),
          }),
          closeLabel: t('Close'),
        })
      } else {
        const done = await executeConversion(dialogQuote, keyRef.current)
        toast.success({
          title: t('Converted {amount} into {result}.', {
            amount: money(done.amount, done.from),
            result: money(done.result, done.to),
          }),
          closeLabel: t('Close'),
        })
      }

      setDialogQuote(null)
      setAmount('')
      setAll(false)
      setRound((value) => value + 1)
      reload()
      refreshProfile().catch(() => {})
    } catch (error) {
      const refusal = conversionRefusal(error)
      if (refusal?.reason_code === 'RATE_CHANGED' && refusal.quote) {
        // Mismo diálogo con los números nuevos y otra clave: se confirma de nuevo o se cancela.
        setDialogQuote(refusal.quote)
        keyRef.current = idempotencyKey()
      }
      setDialogError(describeConversionError(error, dialogQuote.from, t, language))
    }
    setBusy(false)
  }

  if (!locale) {
    return loadError ? (
      <div className="mt-6">
        <FormAlert>{t('Could not load your wallets.')}</FormAlert>
      </div>
    ) : (
      <LoadingSpinner label={t('Loading...')} className="min-h-[160px]" />
    )
  }

  return (
    <div className="mt-6 space-y-5">
      {sources.length === 0 ? (
        <p className="text-sm text-velora-muted">{t('You have no balance to convert.')}</p>
      ) : (
        <form onSubmit={openConfirm} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="block">
              <span className={fieldLabelClass}>{t('From wallet')}</span>
              <select value={from} onChange={(event) => setFromChoice(event.target.value)} className={`${inputClass} cursor-pointer`}>
                {sources.map((wallet) => (
                  <option key={wallet.currency} value={wallet.currency}>
                    {`${wallet.currency} · ${money(wallet.balance, wallet.currency)}`}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={fieldLabelClass}>{t('To currency')}</span>
              <select value={to} onChange={(event) => setToChoice(event.target.value)} className={`${inputClass} cursor-pointer`}>
                {targets.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <label htmlFor="others-convert-amount" className={fieldLabelClass}>
              {t('Amount')} ({from})
            </label>
            <div className="flex items-center gap-4">
              <input
                id="others-convert-amount"
                {...amountInputProps(setAmount)}
                step="any"
                value={all ? (source ? String(source.balance) : '') : amount}
                disabled={all}
                placeholder={t('Amount')}
                className={inputClass}
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-semibold text-zinc-300">
                <input
                  type="checkbox"
                  checked={all}
                  onChange={(event) => setAll(event.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-velora-red"
                />
                {t('All')}
              </label>
            </div>
          </div>

          <div aria-live="polite">
            {previewing && <p className={hintClass}>{t('Calculating...')}</p>}
            {!previewing && quote && <ConversionQuote quote={quote} />}
            {!previewing && <FormAlert>{current?.error}</FormAlert>}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!quote || previewing || busy}
              className="account-btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <i className="fa-solid fa-right-left" aria-hidden="true" />
              {t('Convert')}
            </button>
          </div>
        </form>
      )}

      {frozen.length > 0 && (
        <p className={hintClass}>
          {t('Frozen wallets (not available on this site) cannot be converted: {list}. Contact support.', {
            list: frozen.map((wallet) => wallet.currency).join(', '),
          })}
        </p>
      )}

      <ConfirmDialog
        open={Boolean(dialogQuote)}
        busy={busy}
        title={t('Are you sure?')}
        confirmLabel={switchFirst ? t('Convert and switch') : t('Confirm conversion')}
        cancelLabel={t('Cancel')}
        onCancel={() => setDialogQuote(null)}
        onConfirm={() => execute(switchFirst)}
        extraAction={switchFirst ? { label: t('Only convert'), onClick: () => execute(false) } : null}
      >
        <ConversionQuote quote={dialogQuote} />
        {switchFirst && (
          <p>
            {t('Your active wallet will be {currency}, with a balance of {amount}.', {
              currency: dialogQuote.to,
              amount: money(dialogQuote.to_balance_after, dialogQuote.to),
            })}
            {!dialogQuote.all && ` ${t('The rest of your {currency} balance stays in its own wallet.', { currency: dialogQuote.from })}`}
          </p>
        )}
        {opensWallet && <p className="text-xs text-zinc-500">{t('A new wallet will be created')}</p>}
        <FormAlert>{dialogError}</FormAlert>
      </ConfirmDialog>
    </div>
  )
}

export default WalletConverter
