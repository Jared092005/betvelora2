import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchTransactions, PENDING_STATUS } from '../../api/transactions'
import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import LoadingSpinner from '../spinners/LoadingSpinner'
import { cardClass } from './styles'

const STATUS = {
  [PENDING_STATUS]: { label: 'Pending', className: 'border-amber-500/30 bg-amber-950/30 text-amber-300' },
  COMPLETED: { label: 'Completed', className: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300' },
  REJECTED: { label: 'Rejected', className: 'border-red-500/30 bg-red-950/30 text-red-300' },
}

function formatDate(value, language) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

/**
 * Últimos movimientos de un tipo ('recharge' = depósitos, 'withdrawal' = retiradas),
 * con los pendientes marcados. `refreshKey` cambia tras cada operación para recargar.
 */
function RecentPayments({ type, title, limit = 5, refreshKey = 0 }) {
  const { t, language } = useLanguage()
  const balance = useBalance()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const requestKey = `${type}-${limit}-${refreshKey}`

  useEffect(() => {
    const controller = new AbortController()

    fetchTransactions({ type, perPage: limit, signal: controller.signal })
      .then(({ items }) => setState({ key: requestKey, items: items.slice(0, limit), error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: requestKey, items: [], error })
      })

    return () => controller.abort()
  }, [type, limit, requestKey])

  const loading = state.key !== requestKey

  return (
    <section className={`overflow-hidden ${cardClass}`}>
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4 sm:px-7">
        <h3 className="text-sm font-bold uppercase tracking-wider text-velora-text">{title}</h3>
        <Link to="/account/transactions" className="text-xs font-semibold tracking-wide text-casino-scarlet hover:underline">
          {t('See all')}
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner inline label={t('Loading...')} className="w-full justify-center p-8" />
      ) : state.error ? (
        <p className="p-8 text-center text-xs text-zinc-500 sm:text-sm">{t('Could not load your transactions.')}</p>
      ) : state.items.length === 0 ? (
        <p className="p-8 text-center text-xs font-medium text-zinc-500 sm:p-10 sm:text-sm">{t('No transactions yet')}</p>
      ) : (
        <ul className="divide-y divide-white/[0.05]">
          {state.items.map((tx) => {
            const status = STATUS[tx.Status] ?? { label: tx.Status, className: 'border-white/10 bg-white/5 text-zinc-300' }

            return (
              <li key={tx.Id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-7">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-velora-text">{tx.PaymentMethod || t(type === 'withdrawal' ? 'Withdrawal transaction' : 'Deposit transaction')}</p>
                  <p className="text-[11px] text-zinc-500">{formatDate(tx.CreatedAt, language)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-velora-text">{balance.format(tx.Amount)}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${status.className}`}>
                    {t(status.label)}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default RecentPayments
