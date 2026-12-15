import { useState } from 'react'
import { Link } from 'react-router-dom'

import ActiveBonusCard from '../../components/bonuses/ActiveBonusCard'
import BonusHistoryList from '../../components/bonuses/BonusHistoryList'
import HomePromos from '../../components/home/HomePromos'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useBonusActions } from '../../hooks/useBonusActions'
import { usePlayerBonuses } from '../../hooks/useBonuses'
import { useLanguage } from '../../i18n/LanguageContext'

/** Promociones de la cuenta: bono activo, campañas para reclamar e historial. */
function AccountPromotions() {
  const { t } = useLanguage()
  const player = usePlayerBonuses({ history: true })
  const actions = useBonusActions({ onChange: player.reload })
  const [confirmCancel, setConfirmCancel] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase tracking-wide text-velora-text">{t('Promotions')}</h1>
        <Link to="/promotions" className="text-xs font-semibold tracking-wide text-casino-scarlet hover:underline">
          {t('View all promotions')}
        </Link>
      </div>

      {player.loading ? (
        <LoadingSpinner label={t('Loading...')} className="min-h-[300px]" />
      ) : (
        <>
          {player.activeBonus && (
            <ActiveBonusCard bonus={player.activeBonus} onCancel={() => setConfirmCancel(true)} cancelling={actions.cancelling} />
          )}

          <HomePromos limit={4} />

          <section className="rounded-2xl border border-white/[0.08] bg-velora-card p-5 lg:p-6">
            <h2 className="mb-4 text-base font-bold text-velora-text">{t('Bonus history')}</h2>
            {player.errors.history ? (
              <p className="text-sm text-velora-muted">{t('Could not load the bonuses')}</p>
            ) : player.history.length === 0 ? (
              <p className="text-sm text-zinc-500">{t('Your claimed bonuses will appear here.')}</p>
            ) : (
              <BonusHistoryList items={player.history} />
            )}
          </section>
        </>
      )}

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

export default AccountPromotions
