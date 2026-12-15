import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { useLibrary } from '../../library/LibraryContext'
import { useBalance, useProfileRefresh } from '../../hooks/useBalance'
import { usePlayerBonuses } from '../../hooks/useBonuses'
import { useLanguage } from '../../i18n/LanguageContext'

function displayName(user) {
  const firstName = typeof user?.FirstName === 'string' ? user.FirstName.trim() : ''
  if (firstName) return firstName
  return typeof user?.Username === 'string' ? user.Username : ''
}

function EmptyCard({ icon, iconClass, title, text }) {
  return (
    <section className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-velora-card p-6 text-center">
      <span className={`flex h-14 w-14 items-center justify-center rounded-xl ${iconClass}`}>
        <i className={`${icon} text-2xl`} aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-lg font-bold text-velora-text">{title}</h2>
      <p className="mt-2 max-w-xs text-xs leading-relaxed text-velora-muted">{text}</p>
    </section>
  )
}

function Dashboard() {
  const { t } = useLanguage()
  const { user, refreshProfile } = useAuth()
  const balance = useBalance()
  const { favoriteCount, favoritesReady } = useLibrary()
  const bonuses = usePlayerBonuses()
  const activeBonus = bonuses.activeBonus
  const claimable = bonuses.campaigns.filter((campaign) => !campaign.already_active).length
  const bonusProgress = Math.min(100, Math.max(0, Number(activeBonus?.wagering_percent) || 0))
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState(false)
  const name = displayName(user)

  useProfileRefresh()

  const handleRefresh = async () => {
    setRefreshing(true)
    setRefreshError(false)

    try {
      await refreshProfile()
    } catch {
      setRefreshError(true)
    } finally {
      setRefreshing(false)
    }
  }

  const breakdown = [
    { label: 'Withdrawable', value: balance.withdrawable },
    { label: 'Bonus', value: balance.bonus },
    { label: 'Non withdrawable', value: balance.nonWithdrawable },
  ]

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black uppercase tracking-wide text-velora-text">
        {name ? `${t('Hi')}, ${name}` : t('Hi')}
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-velora-card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-velora-muted">{t('Available balance')}</h2>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label={t('Refresh balance')}
              title={t('Refresh balance')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-velora-muted transition hover:bg-white/[0.08] hover:text-velora-text disabled:cursor-wait"
            >
              <i className={`fa-solid fa-rotate-right text-xs ${refreshing ? 'fa-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-3xl font-black text-casino-scarlet" aria-live="polite">
            {balance.format(balance.total)}
          </p>
          {refreshError && (
            <p className="mt-1 text-xs text-red-300" role="alert">
              {t('Could not update the balance. Please try again.')}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
            {breakdown.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-zinc-500">{t(item.label)}</dt>
                <dd className="mt-1 truncate font-bold text-velora-text">{balance.format(item.value)}</dd>
              </div>
            ))}
          </dl>

          {Number(balance.lockedWinnings) > 0 && (
            <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
              <i className="fa-solid fa-lock mr-2" aria-hidden="true" />
              {t('Locked winnings')}: <span className="font-bold">{balance.format(balance.lockedWinnings)}</span>
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/account/deposit"
              className="account-btn-primary"
            >
              {t('Deposit')}
            </Link>
            <Link
              to="/account/withdrawal"
              className="account-btn-secondary"
            >
              {t('Withdrawal')}
            </Link>
          </div>
        </section>

        {activeBonus || claimable > 0 ? (
          <section className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-velora-card p-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-950/50 text-amber-400">
              <i className="fa-solid fa-gift text-2xl" aria-hidden="true" />
            </span>
            {activeBonus ? (
              <>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-widest text-emerald-300">{t('Active bonus')}</p>
                <h2 className="mt-1 text-lg font-bold text-velora-text">{activeBonus.campaign_name || t('Promotion')}</h2>
                {Number(activeBonus.wagering_required) > 0 && (
                  <div className="mt-4 w-full max-w-xs">
                    <div className="h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                      <div className="h-full rounded-full bg-emerald-400" style={{ width: `${bonusProgress}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-velora-muted">
                      {t('Wagering progress')}: {Math.round(bonusProgress)}%
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="mt-5 text-lg font-bold text-velora-text">
                  {claimable} {claimable === 1 ? t('bonus available') : t('bonuses available')}
                </h2>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-velora-muted">{t('Claim it before it expires.')}</p>
              </>
            )}
            <Link to="/account/promotions" className="account-btn-primary mt-5">
              {t('View promotions')}
            </Link>
          </section>
        ) : (
          <EmptyCard
            icon="fa-solid fa-gift"
            iconClass="bg-amber-950/50 text-amber-400"
            title={t('No promotions yet')}
            text={t('Offers aimed at your account will show up here.')}
          />
        )}

        <EmptyCard
          icon="fa-solid fa-gamepad"
          iconClass="bg-indigo-950/50 text-indigo-300"
          title={t('No sessions yet')}
          text={t('Your recent game sessions will appear here.')}
        />

        {favoritesReady && favoriteCount > 0 ? (
          <section className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-velora-card p-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-yellow-950/50 text-yellow-400">
              <i className="fa-solid fa-star text-2xl" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-lg font-bold text-velora-text">
              {favoriteCount} {favoriteCount === 1 ? t('favorite game') : t('favorite games')}
            </h2>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-velora-muted">
              {t('Your favorite games, always one tap away.')}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/casino?filter=favorites" className="account-btn-primary">
                {t('My Favorites')}
              </Link>
              <Link to="/casino?filter=my" className="account-btn-secondary">
                {t('My Games')}
              </Link>
            </div>
          </section>
        ) : (
          <EmptyCard
            icon="fa-solid fa-star"
            iconClass="bg-yellow-950/50 text-yellow-400"
            title={t('No favorites yet')}
            text={t('Tap the heart on a game to keep it here.')}
          />
        )}
      </div>
    </div>
  )
}

export default Dashboard
