import { useState } from 'react'

import {
  executeSwitchConvert,
  followDefaultCurrency,
  idempotencyKey,
  previewSwitchConvert,
  savePlayerCurrency,
  savePlayerLanguage,
} from '../../api/locale'
import { useAuth } from '../../auth/AuthContext'
import { usePlayerLocale } from '../../hooks/usePlayerLocale'
import { baseLanguage, languageName, SUPPORTED_CODES } from '../../i18n/languages'
import { useLanguage } from '../../i18n/LanguageContext'
import { currencySymbol, formatMoney } from '../../utils/money'
import {
  conversionRefusal,
  describeConversionError,
  describeLocaleError,
  describeSwitchBlock,
} from '../../utils/locale'
import FormAlert from '../auth/FormAlert'
import { fieldLabelClass, hintClass, inputClass } from '../cashier/styles'
import LoadingSpinner from '../spinners/LoadingSpinner'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useToast } from '../ui/ToastContext'
import ConversionQuote from './ConversionQuote'

// "Usar la moneda / el idioma por defecto": la cuenta sigue al del sitio y cambia con él.
const DEFAULT_CHOICE = '__default__'

const currencyChoiceOf = (locale) => (locale?.currency?.pinned === false ? DEFAULT_CHOICE : (locale?.currency?.current ?? ''))
const languageChoiceOf = (locale) => (locale?.language?.follows ? DEFAULT_CHOICE : (locale?.language?.current ?? ''))

/** Un código por idioma que esta app sabe pintar (el primero de cada idioma base). */
function supportedLanguages(list) {
  const seen = new Set()
  return (Array.isArray(list) ? list : []).filter((code) => {
    const base = baseLanguage(code)
    if (!SUPPORTED_CODES.includes(base) || seen.has(base)) return false
    seen.add(base)
    return true
  })
}

const isSwitchBlock = (body) => body && typeof body === 'object' && (body.blocked || Array.isArray(body.blockers))

/**
 * Moneda e idioma de la cuenta (puerto de LocaleCard de frontend/). Solo se ofrecen
 * los valores que la cuenta permite, más "usar el de por defecto". Cambiar de moneda
 * se confirma antes (cambia el monedero activo; los saldos no se convierten), salvo
 * que el jugador elija "cambiar y convertir el saldo". Si el backend indica que no
 * se puede cambiar (bono activo, operaciones pendientes…), se explica bajo el campo.
 */
function PreferencesForm({ locale, onSaved }) {
  const { t, language: uiLanguage, setLanguage: setUiLanguage } = useLanguage()
  const { refreshProfile } = useAuth()
  const toast = useToast()

  const initialCurrency = currencyChoiceOf(locale)
  const initialLanguage = languageChoiceOf(locale)
  const [currency, setCurrency] = useState(initialCurrency)
  const [language, setLanguage] = useState(initialLanguage)
  const [block, setBlock] = useState(locale.currency?.can_switch?.blocked ? locale.currency.can_switch : null)
  const [notice, setNotice] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  // "Cambiar y convertir el saldo": null, o { quote, key, error } tras pedir el presupuesto.
  const [convert, setConvert] = useState(null)

  const money = (amount, code) => formatMoney(amount, code, uiLanguage)
  const currencies = Array.isArray(locale.currency?.allowed) ? locale.currency.allowed : []
  const wallets = Array.isArray(locale.currency?.wallets) ? locale.currency.wallets : []
  const languages = supportedLanguages(locale.language?.allowed)
  const currentCurrency = locale.currency?.current ?? ''
  // chain_default = lo que tendría la cuenta siguiendo el valor por defecto.
  const defaultCurrency = locale.currency?.chain_default ?? locale.currency?.default ?? ''
  const defaultLanguage = locale.language?.chain_default ?? locale.language?.default ?? ''
  // false = el monedero de la moneda por defecto está desactivado para esta cuenta.
  const defaultCurrencyUnavailable = locale.currency?.chain_default_available === false
  const blockLines = describeSwitchBlock(block, currentCurrency, t, uiLanguage)
  const activeWallet = wallets.find((wallet) => wallet.active)
  const activeDisabled = Boolean(activeWallet && activeWallet.enabled === false)

  const currencyChanged = currency !== initialCurrency
  const languageChanged = language !== initialLanguage
  const targetCurrency = currency === DEFAULT_CHOICE ? defaultCurrency : currency
  const targetWallet = wallets.find((wallet) => wallet.currency === targetCurrency)
  const activeBalance = Number(activeWallet?.balance) || 0
  // Convertir necesita una moneda concreta (no "la de por defecto") y saldo en el monedero activo.
  const canConvert = currencyChanged && currency !== DEFAULT_CHOICE && targetCurrency !== currentCurrency && activeBalance > 0

  const currencyLabel = (code) => {
    const symbol = currencySymbol(code, uiLanguage)
    return symbol && symbol !== code ? `${code} (${symbol})` : code
  }

  const closeDialog = () => {
    setConfirmOpen(false)
    setConvert(null)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setNotice(null)
    // Cambiar de monedero activo es una consecuencia que el jugador confirma antes.
    if (currencyChanged && targetCurrency !== currentCurrency && !block) {
      setConfirmOpen(true)
      return
    }
    save()
  }

  const save = async () => {
    setSaving(true)
    let latest = null

    try {
      if (currencyChanged && !block) {
        try {
          latest = currency === DEFAULT_CHOICE ? await followDefaultCurrency() : await savePlayerCurrency(currency)
          refreshProfile().catch(() => {})
        } catch (error) {
          if (error?.status === 409 && isSwitchBlock(error.data?.message)) {
            // No se ha cambiado nada: se vuelve a la moneda guardada y se explica por qué.
            closeDialog()
            setCurrency(initialCurrency)
            setBlock(error.data.message)
            setSaving(false)
            return
          }
          throw error
        }
      }

      closeDialog()

      if (languageChanged) {
        latest = await savePlayerLanguage(language === DEFAULT_CHOICE ? null : language)
        // La web cambia de idioma al momento, sin recargar.
        setUiLanguage(latest?.language?.current || (language === DEFAULT_CHOICE ? defaultLanguage : language))
      }

      toast.success({ title: t('Information updated'), closeLabel: t('Close') })
      onSaved(latest ?? locale)
    } catch (error) {
      closeDialog()
      setSaving(false)
      if (latest) {
        // La moneda se guardó pero el idioma no: se muestra lo guardado y el error.
        onSaved(latest, { type: 'error', text: describeLocaleError(error, t) })
        return
      }
      setCurrency(initialCurrency)
      setLanguage(initialLanguage)
      setNotice({ type: 'error', text: describeLocaleError(error, t) })
    }
  }

  const previewConvert = async (keepError = '') => {
    setSaving(true)
    try {
      const result = await previewSwitchConvert(targetCurrency)
      setConvert({ quote: result?.conversion ?? null, key: idempotencyKey(), error: keepError })
    } catch (error) {
      setConvert({ quote: null, key: null, error: describeConversionError(error, currentCurrency, t, uiLanguage) })
    }
    setSaving(false)
  }

  const executeConvert = async () => {
    if (!convert?.quote) return
    setSaving(true)

    try {
      const result = await executeSwitchConvert(targetCurrency, convert.quote, convert.key)
      refreshProfile().catch(() => {})
      closeDialog()
      toast.success({
        title: t('Currency changed and balance converted: {result}.', {
          result: money(result?.conversion?.result ?? 0, targetCurrency),
        }),
        closeLabel: t('Close'),
      })
      onSaved(result?.locale ?? null)
    } catch (error) {
      const refusal = conversionRefusal(error)
      const text = describeConversionError(error, currentCurrency, t, uiLanguage)

      if (refusal && (refusal.reason_code === 'RATE_CHANGED' || refusal.reason_code === 'BALANCE_CHANGED')) {
        // Presupuesto caducado: se pide el actual y se vuelve a preguntar, con el motivo a la vista.
        setSaving(false)
        await previewConvert(text)
        return
      }
      if (refusal && Array.isArray(refusal.blockers)) {
        // Bloqueado como un cambio normal: no ha cambiado nada; el motivo va bajo el campo.
        closeDialog()
        setCurrency(initialCurrency)
        setBlock({ blocked: true, ...refusal })
      } else {
        setConvert((current) => ({ ...current, error: text }))
      }
    }
    setSaving(false)
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <FormAlert type={notice?.type}>{notice?.text}</FormAlert>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className="block">
            <span className={fieldLabelClass}>{t('Currency')}</span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              disabled={Boolean(block) || saving}
              aria-describedby={blockLines.length ? 'others-currency-block' : undefined}
              className={`${inputClass} cursor-pointer disabled:cursor-not-allowed`}
            >
              {defaultCurrency && (
                <option value={DEFAULT_CHOICE} disabled={defaultCurrencyUnavailable && initialCurrency !== DEFAULT_CHOICE}>
                  {t('Use the default currency ({code})', { code: defaultCurrency })}
                  {defaultCurrencyUnavailable ? ` · ${t('Not available')}` : ''}
                </option>
              )}
              {currencies.map((code) => (
                <option key={code} value={code}>
                  {currencyLabel(code)}
                </option>
              ))}
              {/* Una moneda activa que el sitio desactivó se sigue mostrando como la actual. */}
              {currentCurrency && !currencies.includes(currentCurrency) && (
                <option value={currentCurrency} disabled>
                  {`${currencyLabel(currentCurrency)} · ${t('Temporarily disabled')}`}
                </option>
              )}
            </select>
            {blockLines.length > 0 && (
              <span id="others-currency-block" className="mt-2 block space-y-1 text-[11px] leading-relaxed text-amber-300/90">
                {blockLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            )}
            {defaultCurrencyUnavailable && (
              <span className={hintClass}>
                {t('The default currency ({code}) is not available for your account right now.', { code: defaultCurrency })}
              </span>
            )}
            {activeDisabled && (
              <span className={hintClass}>
                {t('Your active currency is temporarily disabled. It will change to {code} as soon as possible.', {
                  code: defaultCurrency,
                })}
              </span>
            )}
          </label>

          <label className="block">
            <span className={fieldLabelClass}>{t('Language')}</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              disabled={saving}
              className={`${inputClass} cursor-pointer`}
            >
              {defaultLanguage && (
                <option value={DEFAULT_CHOICE}>
                  {t('Use the default language ({name})', { name: languageName(defaultLanguage) })}
                </option>
              )}
              {languages.map((code) => (
                <option key={code} value={code}>
                  {languageName(code)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving || (!currencyChanged && !languageChanged)}
            className="account-btn-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <i className={saving ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-floppy-disk'} aria-hidden="true" />
            {saving ? t('Saving...') : t('Save')}
          </button>
        </div>
      </form>

      {convert ? (
        <ConfirmDialog
          open={confirmOpen}
          busy={saving}
          title={t('Switch and convert your balance?')}
          confirmLabel={t('Convert and switch')}
          cancelLabel={t('Cancel')}
          onCancel={closeDialog}
          onConfirm={executeConvert}
        >
          {convert.quote && <ConversionQuote quote={convert.quote} />}
          {convert.quote && <p>{t('Your active wallet will be {currency}.', { currency: targetCurrency })}</p>}
          <FormAlert>{convert.error}</FormAlert>
        </ConfirmDialog>
      ) : (
        <ConfirmDialog
          open={confirmOpen}
          busy={saving}
          title={t('Change your currency?')}
          confirmLabel={t('Change currency')}
          cancelLabel={t('Cancel')}
          onCancel={closeDialog}
          onConfirm={save}
          extraAction={canConvert ? { label: t('Switch and convert balance'), onClick: () => previewConvert() } : null}
        >
          <p>
            {t('Your active wallet will be {currency}, with a balance of {amount}.', {
              currency: targetCurrency,
              amount: money(targetWallet ? targetWallet.balance : 0, targetCurrency),
            })}
          </p>
          <p>
            {t('Your {currency} balance stays in its own wallet. Balances are never converted between currencies.', {
              currency: currentCurrency,
            })}
          </p>
          {canConvert && (
            <p>
              {t('Or convert your whole {currency} balance into {target} and switch, at the current exchange rate.', {
                currency: currentCurrency,
                target: targetCurrency,
              })}
            </p>
          )}
          {currency === DEFAULT_CHOICE && (
            <p>{t('Your account will follow the default currency: if it changes, your active wallet changes with it.')}</p>
          )}
        </ConfirmDialog>
      )}
    </>
  )
}

function PreferencesCard() {
  const { t } = useLanguage()
  const { locale, error, setLocale, reload } = usePlayerLocale()
  // Tras guardar, el formulario se vuelve a montar con lo que devolvió el servidor.
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState(null)

  if (!locale) {
    return error ? (
      <div className="mt-6">
        <FormAlert>{t('Could not load your currency and language.')}</FormAlert>
      </div>
    ) : (
      <LoadingSpinner label={t('Loading...')} className="min-h-[160px]" />
    )
  }

  return (
    <>
      {notice && (
        <div className="mt-6">
          <FormAlert type={notice.type}>{notice.text}</FormAlert>
        </div>
      )}
      <PreferencesForm
        key={version}
        locale={locale}
        onSaved={(data, nextNotice = null) => {
          if (data) setLocale(data)
          else reload()
          setNotice(nextNotice)
          setVersion((value) => value + 1)
        }}
      />
    </>
  )
}

export default PreferencesCard
