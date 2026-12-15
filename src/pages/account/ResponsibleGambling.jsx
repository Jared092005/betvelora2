import { useEffect, useState } from 'react'

import { deleteLimit, fetchLimits, LIMIT_TYPES, saveLimit } from '../../api/account'
import FormAlert from '../../components/auth/FormAlert'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useToast } from '../../components/ui/ToastContext'
import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import { amountInputProps } from '../../utils/numberInput'

const LIMIT_LABELS = {
  deposit_daily: 'Daily deposit limit',
  deposit_weekly: 'Weekly deposit limit',
  deposit_monthly: 'Monthly deposit limit',
  loss_daily: 'Daily loss limit',
  loss_weekly: 'Weekly loss limit',
  loss_monthly: 'Monthly loss limit',
  session_duration: 'Session time limit',
}

const LIMIT_ICONS = {
  deposit: 'fa-solid fa-wallet',
  loss: 'fa-solid fa-arrow-trend-down',
  session: 'fa-regular fa-clock',
}

const fieldClass =
  'w-full rounded-xl border border-white/[0.09] bg-velora-black px-3.5 py-3 text-sm text-velora-text placeholder-zinc-500 focus:border-casino-scarlet focus:outline-none focus:ring-1 focus:ring-casino-scarlet disabled:opacity-60'

function formatDate(value, language) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value ?? ''
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date)
}

function ResponsibleGambling() {
  const { t, language } = useLanguage()
  const toast = useToast()
  const balance = useBalance()
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState({ key: null, limits: [], error: null })
  const [chosenType, setChosenType] = useState('')
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deletingType, setDeletingType] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchLimits({ signal: controller.signal })
      .then((limits) => setState({ key: nonce, limits, error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: nonce, limits: [], error })
      })

    return () => controller.abort()
  }, [nonce])

  const loading = state.key !== nonce
  // Un límite por tipo: el selector solo ofrece los tipos que aún no están puestos.
  const existingTypes = new Set(state.limits.map((limit) => limit.type))
  const freeTypes = LIMIT_TYPES.filter((type) => !existingTypes.has(type))
  const selectedType = freeTypes.includes(chosenType) ? chosenType : freeTypes[0] ?? ''
  const isDuration = selectedType === 'session_duration'

  const formatLimit = (limit) =>
    limit.type === 'session_duration' ? `${limit.amount} ${t('min')}` : balance.format(limit.amount)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    const value = Number(amount)
    if (!selectedType || !Number.isFinite(value) || value <= 0 || (isDuration && !Number.isInteger(value))) {
      setFormError(isDuration ? t('Enter a whole number of minutes.') : t('Enter a valid amount.'))
      return
    }

    setSaving(true)

    try {
      await saveLimit({ type: selectedType, amount: value })
      setAmount('')
      setNonce((current) => current + 1)
      toast.success({ title: t('Limit saved'), message: t(LIMIT_LABELS[selectedType]), closeLabel: t('Close') })
    } catch (error) {
      setFormError(error?.message || t('An unexpected error occurred.'))
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    const limit = pendingDelete
    setPendingDelete(null)
    if (!limit) return

    setDeletingType(limit.type)

    try {
      await deleteLimit(limit.type)
      setNonce((current) => current + 1)
      toast.success({ title: t('Limit removed'), message: t(LIMIT_LABELS[limit.type] ?? limit.type), closeLabel: t('Close') })
    } catch (error) {
      toast.error({
        title: t('Could not remove the limit'),
        message: error?.message || t('An unexpected error occurred.'),
        closeLabel: t('Close'),
      })
    } finally {
      setDeletingType(null)
    }
  }

  let limitsContent

  if (loading) {
    limitsContent = <LoadingSpinner label={t('Loading...')} className="flex-1" />
  } else if (state.error) {
    limitsContent = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-sm text-velora-muted">{state.error.message || t('Could not load your limits.')}</p>
        <button type="button" onClick={() => setNonce((current) => current + 1)} className="account-btn-secondary">
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          {t('Try again')}
        </button>
      </div>
    )
  } else if (state.limits.length === 0) {
    limitsContent = (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-zinc-500">{t('You have no limits set yet.')}</p>
      </div>
    )
  } else {
    limitsContent = (
      <ul className="mt-5 space-y-2">
        {state.limits.map((limit) => {
          const icon = LIMIT_ICONS[String(limit.type).split('_')[0]] ?? 'fa-solid fa-shield-heart'

          return (
            <li
              key={limit.id ?? limit.type}
              className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-velora-charcoal px-4 py-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-casino-scarlet/10 text-casino-scarlet">
                <i className={`${icon} text-sm`} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-200">{t(LIMIT_LABELS[limit.type] ?? limit.type)}</p>
                {limit.created_at && (
                  <p className="text-[11px] text-zinc-500">
                    {t('Set on')} {formatDate(limit.created_at, language)}
                  </p>
                )}
              </div>
              <span className="text-sm font-bold text-velora-text">{formatLimit(limit)}</span>
              <button
                type="button"
                onClick={() => setPendingDelete(limit)}
                disabled={deletingType === limit.type}
                aria-label={`${t('Remove')} ${t(LIMIT_LABELS[limit.type] ?? limit.type)}`}
                title={t('Remove')}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition hover:bg-red-950/40 hover:text-red-400 disabled:cursor-wait disabled:opacity-50"
              >
                <i className={`fa-solid ${deletingType === limit.type ? 'fa-spinner fa-spin' : 'fa-trash-can'} text-xs`} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-velora-text">{t('Responsible Gambling Limits')}</h1>
        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-velora-muted">
          {t(
            'Set limits to control your spending and playing time. Decreasing a limit takes effect immediately; increases require a 24-hour waiting period.',
          )}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex min-h-[300px] flex-col rounded-2xl border border-white/[0.08] bg-velora-card p-6">
          <h2 className="text-base font-bold text-velora-text">{t('Your active limits')}</h2>
          {limitsContent}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-velora-card p-6">
          <h2 className="text-base font-bold text-velora-text">{t('Add a new limit')}</h2>

          {!loading && !state.error && freeTypes.length === 0 ? (
            <div className="mt-5">
              <FormAlert type="info">{t('You already have every type of limit. Remove one to set it again.')}</FormAlert>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
              <label className="block">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-velora-muted">{t('Limit type')}</span>
                <select
                  value={selectedType}
                  onChange={(event) => {
                    setChosenType(event.target.value)
                    setFormError('')
                  }}
                  disabled={saving || loading}
                  className={`${fieldClass} cursor-pointer`}
                >
                  {freeTypes.map((type) => (
                    <option key={type} value={type}>
                      {t(LIMIT_LABELS[type])}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-velora-muted">
                  {isDuration ? t('Minutes') : t('Amount')}
                </span>
                <input
                  {...amountInputProps(setAmount)}
                  min="1"
                  step={isDuration ? '1' : '0.01'}
                  value={amount}
                  disabled={saving || loading}
                  placeholder={isDuration ? t('e.g. 60 min') : t('e.g. 50 €')}
                  className={fieldClass}
                />
              </label>

              <FormAlert>{formError}</FormAlert>

              <p className="text-xs leading-relaxed text-zinc-500">
                {t('Lowering a limit applies right away. Raising it only applies after 24 hours.')}
              </p>

              <button type="submit" disabled={saving || loading} className="account-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
                {saving && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
                {saving ? t('Saving...') : t('Save limit')}
              </button>
            </form>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('Remove limit?')}
        description={t('Removing this limit lifts a protection you set for yourself. Are you sure?')}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Remove')}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}

export default ResponsibleGambling
