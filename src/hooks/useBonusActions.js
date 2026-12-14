import { useState } from 'react'

import { cancelActiveBonus, claimBonus } from '../api/bonuses'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/ToastContext'
import { useLanguage } from '../i18n/LanguageContext'

/**
 * Reclamar y cancelar bonos, con avisos. `onChange` se llama tras cada acción
 * correcta para recargar los datos; el saldo se refresca porque un bono lo cambia.
 */
export function useBonusActions({ onChange } = {}) {
  const { t } = useLanguage()
  const toast = useToast()
  const { refreshProfile } = useAuth()
  const [claimingId, setClaimingId] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const claim = async (campaign) => {
    if (claimingId !== null) return
    setClaimingId(campaign.id)

    try {
      await claimBonus(campaign.id)
      toast.success({ title: t('Bonus claimed'), message: campaign.name, closeLabel: t('Close') })
      refreshProfile().catch(() => {})
      onChange?.()
    } catch (error) {
      toast.error({
        title: t('Could not claim the bonus'),
        message: error?.message || t('An unexpected error occurred.'),
        closeLabel: t('Close'),
      })
    } finally {
      setClaimingId(null)
    }
  }

  const cancel = async () => {
    if (cancelling) return
    setCancelling(true)

    try {
      await cancelActiveBonus()
      toast.success({ title: t('Bonus cancelled'), closeLabel: t('Close') })
      refreshProfile().catch(() => {})
      onChange?.()
    } catch (error) {
      toast.error({
        title: t('Could not cancel the bonus'),
        message: error?.message || t('An unexpected error occurred.'),
        closeLabel: t('Close'),
      })
    } finally {
      setCancelling(false)
    }
  }

  return { claim, cancel, claimingId, cancelling }
}
