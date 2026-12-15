import { useLanguage } from '../../i18n/LanguageContext'
import { formatMoney } from '../../utils/money'
import { rateLine } from '../../utils/locale'

function Row({ label, children, strong = false }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 ${strong ? 'border-y border-white/[0.06] py-2.5' : ''}`}>
      <dt className={strong ? 'text-sm font-bold text-velora-text' : 'text-xs text-velora-muted'}>{label}</dt>
      <dd className={`text-right ${strong ? 'text-base font-black text-velora-text' : 'text-xs font-semibold text-zinc-200'}`}>
        {children}
      </dd>
    </div>
  )
}

/**
 * El presupuesto tal como el jugador tiene que verlo antes de confirmar: lo que sale,
 * el tipo de cambio de este momento, lo que llega (redondeado a la baja) y cómo quedan
 * los dos saldos. Todo viene del servidor; aquí no se calcula nada.
 */
function ConversionQuote({ quote }) {
  const { t, language } = useLanguage()
  if (!quote) return null

  const money = (amount, currency) => formatMoney(amount, currency, language)
  const dates = [
    quote.rate_dates?.from && `${quote.from}: ${quote.rate_dates.from}`,
    quote.rate_dates?.to && `${quote.to}: ${quote.rate_dates.to}`,
  ].filter(Boolean)

  return (
    <div>
      <dl className="rounded-xl border border-white/[0.06] bg-black/20 px-4 py-2">
        <Row label={t('You convert')}>{money(quote.amount, quote.from)}</Row>
        <Row label={t('Market rate')}>{rateLine(quote, 'market_rate')}</Row>
        <Row label={t('Applied rate')}>{rateLine(quote, 'rate')}</Row>
        {dates.length > 0 && <Row label={t('Rate updated')}>{dates.join(' · ')}</Row>}
        <Row label={t('Exchange fee')}>
          {Number(quote.margin_pct) > 0 ? (
            `${money(quote.fee_amount, quote.fee_currency || quote.to)} (${Number(quote.margin_pct)} %)`
          ) : (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              {t('No fee')}
            </span>
          )}
        </Row>
        <Row label={t('You receive')} strong>
          {money(quote.result, quote.to)}
        </Row>
        <Row label={t('New {currency} balance', { currency: quote.from })}>{money(quote.from_balance_after, quote.from)}</Row>
        <Row label={t('New {currency} balance', { currency: quote.to })}>{money(quote.to_balance_after, quote.to)}</Row>
      </dl>
      <p className="mt-2 text-[11px] text-zinc-500">{t('The result is rounded down to the smallest unit of the currency.')}</p>
    </div>
  )
}

export default ConversionQuote
