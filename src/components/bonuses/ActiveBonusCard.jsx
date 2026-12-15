import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import { bonusTypeMeta, formatBonusDate } from '../../utils/bonuses'

/** Bono activo del jugador (GET /bonuses/active) con su progreso de apuesta. */
function ActiveBonusCard({ bonus, onCancel, cancelling = false }) {
  const { t, language } = useLanguage()
  const balance = useBalance()
  const type = bonusTypeMeta(bonus.type)
  const required = Number(bonus.wagering_required)
  const done = Number(bonus.wagering_done) || 0
  const percent = Math.min(100, Math.max(0, Number(bonus.wagering_percent) || (required > 0 ? (done / required) * 100 : 0)))
  const spinsTotal = Number(bonus.free_spins_total)

  return (
    <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/30 via-velora-card to-velora-obsidian p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/60 text-emerald-300">
            <i className={`${type.icon} text-lg`} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">{t('Active bonus')}</p>
            <h3 className="text-lg font-bold text-velora-text">{bonus.campaign_name || bonus.name || t(type.label)}</h3>
          </div>
        </div>
        {bonus.expires_at && (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-300">
            {t('Expires')}: {formatBonusDate(bonus.expires_at, language)}
          </span>
        )}
      </div>

      <dl className="mt-5 grid gap-3 text-xs sm:grid-cols-2">
        {Number(bonus.bonus_balance) > 0 && (
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
            <dt className="text-zinc-500">{t('Bonus balance')}</dt>
            <dd className="mt-1 text-base font-bold text-velora-text">{balance.format(bonus.bonus_balance)}</dd>
          </div>
        )}
        {spinsTotal > 0 && (
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
            <dt className="text-zinc-500">{t('Free Spins')}</dt>
            <dd className="mt-1 text-base font-bold text-velora-text">
              {Number(bonus.free_spins_used) || 0} / {spinsTotal}
            </dd>
          </div>
        )}
      </dl>

      {required > 0 && (
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-velora-muted">{t('Wagering progress')}</span>
            <span className="font-semibold text-velora-text">
              {balance.format(done)} / {balance.format(required)}
            </span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
            aria-label={t('Wagering progress')}
          >
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1 text-right text-[11px] text-zinc-500">{Math.round(percent)}%</p>
        </div>
      )}

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={cancelling}
          className="mt-5 cursor-pointer text-xs font-semibold text-velora-muted underline-offset-4 transition hover:text-red-400 hover:underline disabled:cursor-wait disabled:opacity-60"
        >
          {cancelling ? t('Cancelling...') : t('Cancel bonus')}
        </button>
      )}
    </section>
  )
}

export default ActiveBonusCard
