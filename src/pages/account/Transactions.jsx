import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchTransactions, PENDING_STATUS } from '../../api/transactions'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatMoney } from '../../utils/money'

const PER_PAGE = 20

// `type` es el GameType del backend ('recharge' = depósito).
const TYPE_FILTERS = [
  { key: 'all', label: 'All', type: undefined },
  { key: 'deposits', label: 'Deposits', type: 'recharge' },
  { key: 'withdrawals', label: 'Withdrawals', type: 'withdrawal' },
  { key: 'bets', label: 'Bets / Casino', type: 'spin' },
]

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: PENDING_STATUS, label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
]

const TYPE_LABELS = {
  spin: 'Bet',
  freespin: 'Free spin',
  bonus: 'Bonus',
  gamble: 'Gamble',
  gamble_collect: 'Gamble',
  refund: 'Refund',
  // Sustantivo, no el verbo de los botones ("Depositar" / "Retirar").
  recharge: 'Deposit transaction',
  withdrawal: 'Withdrawal transaction',
  conversion: 'Conversion',
}

const STATUS_STYLES = {
  [PENDING_STATUS]: { label: 'Pending', className: 'border-amber-500/30 bg-amber-950/30 text-amber-300' },
  COMPLETED: { label: 'Completed', className: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300' },
  REJECTED: { label: 'Rejected', className: 'border-red-500/30 bg-red-950/30 text-red-300' },
}

// Movimientos que suman saldo cuando la API no manda el saldo antes/después.
const CREDIT_TYPES = new Set(['recharge', 'bonus', 'refund', 'freespin', 'gamble_collect'])

/** 'in' (suma) u 'out' (resta): se mide con el saldo antes/después si viene. */
function direction(tx) {
  const before = Number(tx.BalanceBefore)
  const after = Number(tx.BalanceAfter)
  if (Number.isFinite(before) && Number.isFinite(after) && before !== after) return after > before ? 'in' : 'out'
  return CREDIT_TYPES.has(tx.GameType) ? 'in' : 'out'
}

function formatDate(value, language) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function useTransactionPages({ type, status }) {
  const [nonce, setNonce] = useState(0)
  const requestKey = JSON.stringify([type, status, nonce])
  const [state, setState] = useState({ key: null, items: [], page: 0, lastPage: 1, total: 0, error: null })
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetchTransactions({ type, status, page: 1, perPage: PER_PAGE, signal: controller.signal })
      .then(({ items, pagination }) =>
        setState({
          key: requestKey,
          items,
          page: 1,
          lastPage: pagination?.last_page ?? 1,
          total: pagination?.total ?? items.length,
          error: null,
        }),
      )
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: requestKey, items: [], page: 0, lastPage: 1, total: 0, error })
      })

    return () => controller.abort()
  }, [type, status, requestKey])

  const current = state.key === requestKey ? state : null
  const hasMore = Boolean(current && current.page > 0 && current.page < current.lastPage)

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return
    setLoadingMore(true)

    try {
      const nextPage = current.page + 1
      const { items, pagination } = await fetchTransactions({ type, status, page: nextPage, perPage: PER_PAGE })

      setState((previous) => {
        if (previous.key !== requestKey) return previous
        const seen = new Set(previous.items.map((tx) => tx.Id))
        return {
          ...previous,
          items: [...previous.items, ...items.filter((tx) => !seen.has(tx.Id))],
          page: nextPage,
          lastPage: pagination?.last_page ?? previous.lastPage,
        }
      })
    } catch (error) {
      setState((previous) => (previous.key === requestKey ? { ...previous, error } : previous))
    } finally {
      setLoadingMore(false)
    }
  }, [hasMore, loadingMore, current, type, status, requestKey])

  return {
    items: current?.items ?? [],
    total: current?.total ?? 0,
    loading: !current,
    loadingMore,
    error: current?.error ?? null,
    hasMore,
    loadMore,
    reload: () => setNonce((value) => value + 1),
  }
}

function Transactions() {
  const { t, language } = useLanguage()
  const balance = useBalance()
  const [typeKey, setTypeKey] = useState('all')
  const [status, setStatus] = useState('')
  const typeFilter = TYPE_FILTERS.find((filter) => filter.key === typeKey) ?? TYPE_FILTERS[0]
  const list = useTransactionPages({ type: typeFilter.type, status: status || undefined })
  const filtered = typeKey !== 'all' || Boolean(status)

  const money = (amount, tx) => formatMoney(amount, tx.CurrencyCode || balance.currency, language)

  let content

  if (list.loading) {
    content = <LoadingSpinner label={t('Loading...')} className="min-h-[460px]" />
  } else if (list.error && list.items.length === 0) {
    content = (
      <div className="flex min-h-[460px] flex-col items-center justify-center gap-4 p-8 text-center">
        <i className="fa-solid fa-triangle-exclamation text-3xl text-casino-scarlet" aria-hidden="true" />
        <p className="max-w-md text-sm text-velora-muted">{list.error.message || t('Could not load your transactions.')}</p>
        <button type="button" onClick={list.reload} className="account-btn-secondary">
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          {t('Try again')}
        </button>
      </div>
    )
  } else if (list.items.length === 0) {
    content = (
      <div className="flex min-h-[460px] flex-col items-center justify-center p-8 text-center">
        <i className="fa-solid fa-receipt text-4xl text-casino-scarlet" aria-hidden="true" />
        <h2 className="mt-5 text-2xl font-bold text-velora-text">
          {filtered ? t('No transactions match these filters') : t('No transactions yet')}
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-velora-muted">
          {filtered
            ? t('Try another type or status.')
            : t('Your deposits, withdrawals and bets will show up here once you start playing.')}
        </p>
        {!filtered && (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/account/deposit" className="account-btn-primary">
              {t('Make a deposit')}
            </Link>
            <Link to="/casino" className="account-btn-secondary">
              {t('Explore games')}
            </Link>
          </div>
        )}
      </div>
    )
  } else {
    content = (
      <>
        <div
          className="hidden grid-cols-[1.1fr_1.6fr_1.2fr_0.9fr_1.1fr] gap-4 border-b border-white/[0.06] px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500 lg:grid"
          aria-hidden="true"
        >
          <span>{t('Type')}</span>
          <span>{t('Detail')}</span>
          <span>{t('Date')}</span>
          <span>{t('Status')}</span>
          <span className="text-right">{t('Amount')}</span>
        </div>

        <ul className="divide-y divide-white/[0.05]">
          {list.items.map((tx) => {
            const way = direction(tx)
            const statusStyle = STATUS_STYLES[tx.Status] ?? {
              label: tx.Status,
              className: 'border-white/10 bg-white/5 text-zinc-300',
            }
            const detail = tx.Game?.Name
              ? tx.Game.Name
              : tx.Conversion
                ? `${tx.Conversion.From} → ${tx.Conversion.To}`
                : tx.PaymentMethod || '—'

            return (
              <li
                key={tx.Id}
                className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 px-5 py-4 lg:grid-cols-[1.1fr_1.6fr_1.2fr_0.9fr_1.1fr] lg:items-center lg:gap-4 lg:px-6"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      way === 'in' ? 'bg-emerald-950/40 text-emerald-400' : 'bg-red-950/40 text-red-400'
                    }`}
                    aria-hidden="true"
                  >
                    <i className={`fa-solid ${way === 'in' ? 'fa-arrow-down' : 'fa-arrow-up'} text-xs`} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-velora-text">
                      {t(TYPE_LABELS[tx.GameType] ?? tx.GameType ?? 'Transaction')}
                    </span>
                    <span className="block text-[11px] text-zinc-500">#{tx.Id}</span>
                  </span>
                </div>

                <div className="order-last col-span-2 min-w-0 truncate text-xs text-velora-muted lg:order-none lg:col-span-1" title={detail}>
                  {detail}
                </div>

                <div className="order-last col-span-2 text-[11px] text-zinc-500 lg:order-none lg:col-span-1 lg:text-xs lg:text-velora-muted">
                  {formatDate(tx.CreatedAt, language)}
                </div>

                <div className="hidden lg:block">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusStyle.className}`}>
                    {t(statusStyle.label)}
                  </span>
                </div>

                <div className="row-span-1 text-right">
                  <span className="sr-only">{t(way === 'in' ? 'Credit' : 'Debit')}</span>
                  <span className={`block text-sm font-bold ${way === 'in' ? 'text-emerald-400' : 'text-velora-text'}`}>
                    {way === 'in' ? '+' : '−'}
                    {money(Math.abs(Number(tx.Amount) || 0), tx)}
                  </span>
                  {tx.BalanceAfter !== undefined && tx.BalanceAfter !== null && (
                    <span className="block text-[11px] text-zinc-500">
                      {t('Balance')}: {money(tx.BalanceAfter, tx)}
                    </span>
                  )}
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider lg:hidden ${statusStyle.className}`}
                  >
                    {t(statusStyle.label)}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="flex min-h-16 items-center justify-center border-t border-white/[0.06] p-4">
          {list.loadingMore ? (
            <LoadingSpinner inline label={t('Loading...')} />
          ) : list.hasMore ? (
            <button type="button" onClick={list.loadMore} className="account-btn-secondary">
              {t('Load more')}
            </button>
          ) : (
            <span className="text-xs text-zinc-500">{t('End of list')}</span>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="flex items-center gap-3 text-2xl font-black uppercase tracking-wide text-velora-text">
          <i className="fa-solid fa-receipt text-casino-scarlet" aria-hidden="true" />
          {t('Transaction history')}
        </h1>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Type')}>
          {TYPE_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setTypeKey(filter.key)}
              aria-pressed={typeKey === filter.key}
              className={
                typeKey === filter.key
                  ? 'cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black transition'
                  : 'cursor-pointer rounded-full border border-white/10 bg-velora-card px-4 py-1.5 text-xs font-semibold text-velora-muted transition hover:text-velora-text'
              }
            >
              {t(filter.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-xs text-velora-muted">
          <span>{t('Status')}:</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="cursor-pointer rounded-lg border border-white/10 bg-velora-card px-3 py-1.5 text-xs text-velora-text focus:border-velora-red/50 focus:outline-none"
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </label>

        {!list.loading && list.items.length > 0 && (
          <p className="text-xs text-velora-muted" aria-live="polite">
            {t('Showing')} <span className="font-bold text-velora-text">{list.items.length}</span> {t('of')}{' '}
            <span className="font-bold text-velora-text">{Math.max(list.total, list.items.length)}</span> {t('transactions')}
          </p>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-velora-card">{content}</section>
    </div>
  )
}

export default Transactions
