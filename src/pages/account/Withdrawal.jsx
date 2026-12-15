import { useState } from 'react'

import CashierForm from '../../components/cashier/CashierForm'
import RecentPayments from '../../components/cashier/RecentPayments'
import { useBalance, useProfileRefresh } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'

function Withdrawal() {
  const { t } = useLanguage()
  const balance = useBalance()
  // Cambia tras cada retirada aceptada para recargar el historial.
  const [historyKey, setHistoryKey] = useState(0)

  useProfileRefresh()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-velora-text">{t('Withdrawal')}</h1>
        <div className="mt-4 inline-flex w-fit max-w-full flex-col items-start gap-3 rounded-2xl border border-white/10 bg-velora-card px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-velora-muted lg:flex-row lg:items-center lg:rounded-full lg:py-2">
          <div className="flex min-w-0 flex-col lg:flex-row lg:items-center lg:gap-2">
            <span>{t('Withdrawable balance')}</span>
            <span className="mt-0.5 whitespace-nowrap text-sm font-extrabold tracking-wide text-casino-scarlet lg:mt-0">
              {balance.format(balance.withdrawable)}
            </span>
          </div>
          <span className="hidden text-zinc-600 lg:block">|</span>
          <div className="flex min-w-0 flex-col lg:flex-row lg:items-center lg:gap-2">
            <span>{t('Total')}</span>
            <span className="mt-0.5 whitespace-nowrap text-sm font-extrabold tracking-wide text-zinc-200 lg:mt-0">
              {balance.format(balance.total)}
            </span>
          </div>
        </div>
      </div>

      <CashierForm kind="withdrawal" onCompleted={() => setHistoryKey((value) => value + 1)} />

      <RecentPayments type="withdrawal" title={t('Last withdrawals')} refreshKey={historyKey} />
    </div>
  )
}

export default Withdrawal
