import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'

import { fetchInviteOffer } from '../api/bonuses'
import { useAuth } from '../auth/AuthContext'
import { loginPathFor } from '../auth/redirect'
import ActiveBonusCard from '../components/bonuses/ActiveBonusCard'
import BonusHistoryList from '../components/bonuses/BonusHistoryList'
import OfferCard from '../components/bonuses/OfferCard'
import LoadingSpinner from '../components/spinners/LoadingSpinner'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useBonusActions } from '../hooks/useBonusActions'
import { usePlayerBonuses, usePublicOffers } from '../hooks/useBonuses'
import { useLanguage } from '../i18n/LanguageContext'

const TABS = [
  { id: 'available', label: 'Available bonuses' },
  { id: 'active', label: 'Active bonuses' },
  { id: 'history', label: 'Bonus history' },
]

const EMPTY_STATES = {
  available: { title: 'No bonuses available', text: 'No bonuses available at the moment.' },
  active: { title: 'No active bonuses', text: 'Activate a bonus to see it listed here.' },
  history: { title: 'No bonus history', text: 'Your claimed bonuses will appear here.' },
}

function EmptyPanel({ title, text, children }) {
  const { t } = useLanguage()

  return (
    <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-velora-card p-8 text-center">
      <i className="fa-solid fa-gift text-5xl text-amber-500" aria-hidden="true" />
      <h2 className="mt-5 text-2xl font-bold text-velora-text">{t(title)}</h2>
      <p className="mt-2 max-w-md text-sm text-velora-muted">{t(text)}</p>
      {children}
    </div>
  )
}

const ctaClass =
  'mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-velora-red px-6 py-3 text-xs font-bold uppercase tracking-wider text-velora-text shadow-md shadow-velora-ruby/25 transition-all hover:bg-velora-crimson active:scale-90'

/** Oferta de un enlace de invitación (`?invite=<token>`), pública. */
function InviteOffer({ token }) {
  const { t } = useLanguage()
  const { isAuthenticated } = useAuth()
  const [state, setState] = useState({ token: null, offer: null, error: null })

  useEffect(() => {
    const controller = new AbortController()

    fetchInviteOffer(token, { signal: controller.signal })
      .then((offer) => setState({ token, offer, error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ token, offer: null, error })
      })

    return () => controller.abort()
  }, [token])

  if (state.token !== token) return <LoadingSpinner label={t('Loading...')} className="min-h-[380px]" />

  if (!state.offer) {
    const notFound = state.error?.status === 404 || state.error?.status === 200
    return (
      <EmptyPanel
        title={notFound ? 'Promotion not available' : 'Could not load this promotion'}
        text={notFound ? 'This invitation link is no longer valid or does not exist.' : 'Please try again in a moment.'}
      >
        <Link to="/promotions" className={ctaClass}>
          {t('View promotions')}
        </Link>
      </EmptyPanel>
    )
  }

  const inviteCode = state.offer.token || token

  return (
    <div className="mx-auto max-w-xl">
      <OfferCard offer={state.offer} highlight publicOffer>
        {isAuthenticated ? (
          <p className="text-xs text-velora-muted">{t('This invitation is for new players.')}</p>
        ) : (
          <Link to={`/register?invite=${encodeURIComponent(inviteCode)}`} className={ctaClass.replace('mt-6 ', '')}>
            {t('Sign up and claim')}
            <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
          </Link>
        )}
      </OfferCard>
    </div>
  )
}

function Promotions() {
  const { t } = useLanguage()
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const invite = searchParams.get('invite')
  const [activeTab, setActiveTab] = useState('available')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const publicOffers = usePublicOffers({ enabled: !isAuthenticated && !invite })
  const player = usePlayerBonuses({ enabled: isAuthenticated && !invite, history: true })
  const actions = useBonusActions({ onChange: player.reload })

  const loading = isAuthenticated ? player.loading : publicOffers.loading
  const available = isAuthenticated ? player.campaigns : publicOffers.offers
  const counts = {
    available: loading ? null : available.length,
    active: isAuthenticated && !loading ? (player.activeBonus ? 1 : 0) : null,
    history: isAuthenticated && !loading ? player.history.length : null,
  }

  const renderTab = () => {
    if (loading) return <LoadingSpinner label={t('Loading...')} className="min-h-[380px]" />

    if (activeTab === 'available') {
      const error = isAuthenticated ? player.errors.campaigns : publicOffers.error
      if (error && available.length === 0) {
        return (
          <EmptyPanel title="Could not load the bonuses" text="Please try again in a moment.">
            <button type="button" onClick={isAuthenticated ? player.reload : publicOffers.reload} className={ctaClass}>
              {t('Try again')}
            </button>
          </EmptyPanel>
        )
      }

      if (available.length === 0) {
        return (
          <EmptyPanel {...EMPTY_STATES.available}>
            <Link to="/casino" className={ctaClass}>
              {t('Explore games')}
              <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
            </Link>
          </EmptyPanel>
        )
      }

      const blocked = Boolean(player.activeBonus)

      return (
        <div className="space-y-4">
          {isAuthenticated && blocked && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
              {t('You already have an active bonus. Finish or cancel it to claim another one.')}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {available.map((offer, index) => (
              <OfferCard key={offer.id ?? offer.token ?? index} offer={offer} highlight={index === 0} publicOffer={!isAuthenticated}>
                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-velora-red px-4 py-2 text-xs font-bold uppercase tracking-wider text-velora-text transition hover:bg-velora-crimson"
                  >
                    {t('Sign up and claim')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => actions.claim(offer)}
                    disabled={blocked || offer.already_active || actions.claimingId !== null}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-velora-red px-4 py-2 text-xs font-bold uppercase tracking-wider text-velora-text transition hover:bg-velora-crimson disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {actions.claimingId === offer.id
                      ? t('Claiming...')
                      : offer.already_active
                        ? t('Already active')
                        : t('Claim Bonus')}
                  </button>
                )}
              </OfferCard>
            ))}
          </div>
        </div>
      )
    }

    // Bono activo e historial: solo con sesión.
    if (!isAuthenticated) {
      return (
        <EmptyPanel title="Log in to see your bonuses" text="Your active bonus and your bonus history will appear here.">
          <Link to={loginPathFor(location)} className={ctaClass}>
            {t('Login')}
          </Link>
        </EmptyPanel>
      )
    }

    if (activeTab === 'active') {
      if (!player.activeBonus) return <EmptyPanel {...EMPTY_STATES.active} />
      return (
        <ActiveBonusCard bonus={player.activeBonus} onCancel={() => setConfirmCancel(true)} cancelling={actions.cancelling} />
      )
    }

    if (player.errors.history && player.history.length === 0) {
      return (
        <EmptyPanel title="Could not load the bonuses" text="Please try again in a moment.">
          <button type="button" onClick={player.reload} className={ctaClass}>
            {t('Try again')}
          </button>
        </EmptyPanel>
      )
    }

    if (player.history.length === 0) return <EmptyPanel {...EMPTY_STATES.history} />
    return <BonusHistoryList items={player.history} />
  }

  return (
    <div className="flex min-w-0 flex-1 bg-casino-pattern">
      <div className="mx-auto w-full max-w-7xl px-6 py-8 lg:px-8">
        <header className="mb-8">
          <h1 className="text-3xl font-black uppercase tracking-wide text-velora-text">
            {invite ? t('Your invitation') : t('Available Bonuses')}
          </h1>
          <p className="mt-1 text-sm text-velora-muted">
            {invite ? t('A friend invited you to join.') : t('Explore active promotions, deposit match perks, and rewarded spins')}
          </p>
        </header>

        {invite ? (
          <InviteOffer token={invite} />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
            <aside>
              <div className="rounded-2xl border border-white/10 bg-velora-card p-4">
                <h2 className="mb-3 text-[11px] font-bold uppercase tracking-widest text-velora-muted">{t('Bonuses')}</h2>
                <div className="space-y-1" role="tablist" aria-label={t('Bonuses')}>
                  {TABS.map((tab) => {
                    const active = activeTab === tab.id

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={
                          active
                            ? 'flex w-full cursor-pointer items-center justify-between rounded-full bg-velora-red px-4 py-2.5 text-sm font-semibold text-velora-text shadow-md shadow-velora-ruby/25 transition-colors'
                            : 'flex w-full cursor-pointer items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium text-velora-muted transition-colors hover:bg-velora-red/8 hover:text-velora-red-light'
                        }
                      >
                        <span>{t(tab.label)}</span>
                        {counts[tab.id] !== null && <span className="text-[11px]">{counts[tab.id]}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </aside>

            <div role="tabpanel">{renderTab()}</div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title={t('Cancel bonus?')}
        description={t('If you cancel the bonus, its balance and any winnings tied to it will be lost.')}
        cancelLabel={t('Keep bonus')}
        confirmLabel={t('Cancel bonus')}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false)
          actions.cancel()
        }}
      />
    </div>
  )
}

export default Promotions
