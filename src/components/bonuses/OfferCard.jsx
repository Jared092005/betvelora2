import { useState } from 'react'

import { useBalance } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'
import { bonusTypeMeta, bonusValue } from '../../utils/bonuses'

/**
 * Tarjeta de una oferta o campaña de bono. Solo pinta lo que manda el servidor:
 * un dato que no llega simplemente no aparece (sin condiciones inventadas).
 * `highlight` usa el fondo rojo de los banners de la portada.
 */
function OfferCard({ offer, highlight = false, children }) {
  const { t } = useLanguage()
  const balance = useBalance()
  const [bannerFailed, setBannerFailed] = useState(false)
  const type = bonusTypeMeta(offer.type)
  const value = bonusValue(offer, { formatMoney: balance.format, t })
  const wagering = Number(offer.wagering_multiplier)
  const minDeposit = Number(offer.min_deposit)
  const expiryDays = Number(offer.expiry_days)
  const banner = offer.banner_url || offer.banner

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-xl border transition-all duration-300 hover:shadow-xl ${
        highlight
          ? 'border-red-500/30 bg-gradient-to-br from-red-950/40 via-velora-card to-velora-black hover:border-red-500/60 hover:shadow-red-950/30'
          : 'border-white/10 bg-gradient-to-br from-[#181820] via-velora-card to-velora-black hover:border-white/30 hover:shadow-black/50'
      }`}
    >
      {banner && !bannerFailed && (
        <img
          src={banner}
          alt=""
          loading="lazy"
          onError={() => setBannerFailed(true)}
          className="aspect-[16/6] w-full object-cover"
        />
      )}

      <div className="relative flex flex-1 flex-col p-5">
        <div
          className={`pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rounded-full blur-2xl transition-all duration-500 ${
            highlight ? 'bg-velora-red/10 group-hover:bg-velora-red/20' : 'bg-white/5 group-hover:bg-white/10'
          }`}
        />

        <div className="relative z-10 space-y-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              highlight ? 'border-red-800/40 bg-red-950/60 text-red-400' : 'border-white/20 bg-white/[0.05] text-zinc-300'
            }`}
          >
            <i className={type.icon} aria-hidden="true" />
            {t(type.label)}
          </span>

          <h3 className="text-base font-bold tracking-wide text-white">{offer.name || offer.campaign_name || t('Promotion')}</h3>

          {value && <p className="text-2xl font-black tracking-tight text-white">{value}</p>}

          {offer.description && <p className="text-xs leading-relaxed text-zinc-400">{offer.description}</p>}

          <ul className="space-y-1 text-[11px] text-zinc-400">
            {wagering > 1 && (
              <li>
                <i className="fa-solid fa-arrows-rotate mr-1.5 text-zinc-500" aria-hidden="true" />
                {t('Wagering requirement')}: x{wagering}
              </li>
            )}
            {minDeposit > 0 && (
              <li>
                <i className="fa-solid fa-wallet mr-1.5 text-zinc-500" aria-hidden="true" />
                {t('Min. deposit')}: {balance.format(minDeposit)}
              </li>
            )}
            {expiryDays > 0 && (
              <li>
                <i className="fa-regular fa-clock mr-1.5 text-zinc-500" aria-hidden="true" />
                {t('Valid for')} {expiryDays} {t('days')}
              </li>
            )}
          </ul>
        </div>

        {children && <div className="relative z-10 mt-auto pt-4">{children}</div>}
      </div>
    </article>
  )
}

export default OfferCard
