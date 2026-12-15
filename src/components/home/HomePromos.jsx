import { Link } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { useBonusActions } from '../../hooks/useBonusActions'
import { usePlayerBonuses, usePublicOffers } from '../../hooks/useBonuses'
import { useLanguage } from '../../i18n/LanguageContext'
import OfferCard from '../bonuses/OfferCard'

const primaryButton =
  'inline-flex cursor-pointer items-center gap-2 rounded-full bg-velora-red px-3.5 py-1.5 text-xs font-semibold tracking-wider text-velora-text shadow-md shadow-velora-ruby/30 transition-all duration-200 hover:bg-velora-crimson active:scale-90 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryButton =
  'inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold tracking-wider text-velora-text transition-all duration-200 hover:bg-white/10 active:scale-90'

/**
 * Banners de promociones de la portada con ofertas reales:
 * - sin sesión: ofertas públicas del sitio (GET /site/offers) → registro;
 * - con sesión: campañas reclamables del jugador (GET /bonuses).
 * Si no hay ninguna, la sección no se pinta (nada de promociones de ejemplo).
 */
function HomePromos({ limit = 2 }) {
  const { t } = useLanguage()
  const { isAuthenticated } = useAuth()
  const publicOffers = usePublicOffers({ enabled: !isAuthenticated })
  const player = usePlayerBonuses({ enabled: isAuthenticated })
  const actions = useBonusActions({ onChange: player.reload })

  const offers = isAuthenticated
    ? player.campaigns.filter((campaign) => !campaign.already_active).slice(0, limit)
    : publicOffers.offers.slice(0, limit)

  if (offers.length === 0) return null

  const blocked = Boolean(player.activeBonus)

  return (
    <section className="mx-auto max-w-7xl" data-purpose="promo-banners">
      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {offers.map((offer, index) => {
          const highlight = index === 0
          const buttonClass = highlight ? primaryButton : secondaryButton

          return (
            <OfferCard key={offer.id ?? offer.token ?? offer.name} offer={offer} highlight={highlight} publicOffer={!isAuthenticated}>
              {!isAuthenticated ? (
                <Link to="/register" className={buttonClass}>
                  <span>{t('Sign up and claim')}</span>
                  <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
                </Link>
              ) : blocked ? (
                <Link to="/promotions" className={buttonClass}>
                  <span>{t('View promotions')}</span>
                  <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => actions.claim(offer)}
                  disabled={actions.claimingId !== null}
                  className={buttonClass}
                >
                  <span>{actions.claimingId === offer.id ? t('Claiming...') : t('Claim Bonus')}</span>
                  <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
                </button>
              )}
            </OfferCard>
          )
        })}
      </div>
    </section>
  )
}

export default HomePromos
