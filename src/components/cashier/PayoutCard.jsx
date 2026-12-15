import { useEffect, useState } from 'react'

import { fetchPayoutCards, updatePayoutCard } from '../../api/cashier'
import { useLanguage } from '../../i18n/LanguageContext'
import LoadingSpinner from '../spinners/LoadingSpinner'

function VirtualCard({ card, t }) {
  return (
    <div
      aria-label={`${t('Card')} •••• ${card.pan_display}`}
      className="flex aspect-[1.586/1] w-full max-w-xs flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-[color-mix(in_srgb,var(--color-velora-red)_18%,var(--color-velora-black))] via-[#1a1a22] to-velora-obsidian p-5 text-velora-text shadow-xl shadow-black/40"
    >
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-widest text-zinc-300">
        <span>{card.is_active ? t('Active card') : t('Card')}</span>
        {card.brand && <span className="text-velora-text">{String(card.brand).replace(/_/g, ' ')}</span>}
      </div>
      <div className="font-mono text-lg tracking-[0.18em]">•••• •••• •••• {card.pan_display}</div>
      <div className="flex items-center justify-between text-[11px] text-velora-muted">
        <span>{card.cardholder_masked || ''}</span>
        <span>{card.expiry ? `${t('Exp.')} ${card.expiry}` : ''}</span>
      </div>
    </div>
  )
}

/**
 * Tarjeta en la que se cobran las retiradas a tarjeta (GET /cards). Las tarjetas salen
 * de depósitos con tarjeta confirmados; el cliente nunca envía el token de la tarjeta.
 * Si aparece una tarjeta nueva (`candidate`), se pregunta antes de usarla.
 * `onChange(data | null)` informa al formulario: null = aún sin datos.
 */
function PayoutCard({ onChange }) {
  const { t } = useLanguage()
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchPayoutCards({ signal: controller.signal })
      .then((data) => {
        setState({ loading: false, error: null, data })
        onChange?.(data ?? {})
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ loading: false, error, data: null })
        onChange?.(null)
      })

    return () => controller.abort()
  }, [nonce, onChange])

  const runAction = async (action, cardId) => {
    setBusy(true)
    setActionError('')

    try {
      const data = await updatePayoutCard(action, cardId)
      setState({ loading: false, error: null, data })
      onChange?.(data ?? {})
    } catch (error) {
      setActionError(error?.message || t('Could not update your card. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  if (state.loading) return <LoadingSpinner inline label={t('Loading your cards...')} />

  if (state.error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-xs text-red-200" role="alert">
        <p>{t('Could not load your cards.')}</p>
        <button
          type="button"
          onClick={() => {
            setState({ loading: true, error: null, data: null })
            setNonce((value) => value + 1)
          }}
          className="mt-3 font-bold uppercase tracking-wider text-red-300 hover:text-velora-text"
        >
          {t('Try again')}
        </button>
      </div>
    )
  }

  const { active, candidate, pending } = state.data ?? {}

  return (
    <div className="space-y-3">
      {candidate && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-xs text-amber-100" role="alert">
          <p className="font-bold uppercase tracking-wider text-amber-300">{t('Security notice')}</p>
          <p className="mt-1">
            {t('A new card has been detected')} (•••• {candidate.pan_display}). {t('Do you want to use it as your active card?')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction('activate', candidate.id)}
              className="account-btn-primary px-4 py-2"
            >
              {t('Use this card')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction('dismiss', candidate.id)}
              className="account-btn-secondary px-4 py-2"
            >
              {t('Keep my current card')}
            </button>
          </div>
        </div>
      )}

      {active ? (
        <>
          <VirtualCard card={active} t={t} />
          <p className="text-[11px] text-zinc-500">{t('The withdrawal will be paid to this card.')}</p>
        </>
      ) : pending ? (
        <p className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3 text-xs text-sky-100" role="status">
          {t('Card registered, pending verification for withdrawals. It will be verified with your next deposit with this card.')}
        </p>
      ) : (
        <p className="text-[11px] text-zinc-500">{t('No saved card: enter your card details below to withdraw.')}</p>
      )}

      {actionError && (
        <p className="text-[11px] text-red-400" role="alert">
          {actionError}
        </p>
      )}
    </div>
  )
}

export default PayoutCard
