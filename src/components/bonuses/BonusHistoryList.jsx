import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import { BONUS_STATUS, bonusTypeMeta, formatBonusDate } from '../../utils/bonuses'

/** Historial de bonos del jugador (GET /bonuses/mine). */
function BonusHistoryList({ items }) {
  const { t, language } = useLanguage()
  const balance = useBalance()

  return (
    <ul className="space-y-3">
      {items.map((bonus) => {
        const type = bonusTypeMeta(bonus.type)
        const status = BONUS_STATUS[bonus.status] ?? {
          label: bonus.status ?? '—',
          className: 'border-white/10 bg-white/[0.04] text-velora-muted',
        }
        const required = Number(bonus.wagering_required)
        const percent = Math.min(100, Math.max(0, Number(bonus.wagering_percent) || 0))

        return (
          <li
            key={bonus.id ?? `${bonus.campaign_name}-${bonus.activated_at}`}
            className="flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.08] bg-velora-charcoal p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-zinc-300">
              <i className={type.icon} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-velora-text">{bonus.campaign_name || t(type.label)}</p>
              <p className="text-[11px] text-zinc-500">
                {t(type.label)}
                {bonus.activated_at && ` · ${formatBonusDate(bonus.activated_at, language)}`}
                {bonus.expires_at && ` → ${formatBonusDate(bonus.expires_at, language)}`}
              </p>
              {bonus.status === 'ACTIVE' && required > 0 && (
                <div className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${percent}%` }} />
                </div>
              )}
            </div>
            <div className="text-right">
              {Number(bonus.bonus_balance) > 0 && (
                <p className="text-sm font-bold text-velora-text">{balance.format(bonus.bonus_balance)}</p>
              )}
              {Number(bonus.locked_winnings) > 0 && (
                <p className="text-[11px] text-amber-300">
                  {t('Locked winnings')}: {balance.format(bonus.locked_winnings)}
                </p>
              )}
              <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${status.className}`}>
                {t(status.label)}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default BonusHistoryList
