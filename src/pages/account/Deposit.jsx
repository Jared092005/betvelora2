import { useState } from 'react'

import CashierForm from '../../components/cashier/CashierForm'
import RecentPayments from '../../components/cashier/RecentPayments'
import { useBalance, useProfileRefresh } from '../../hooks/useBalance'
import { useLanguage } from '../../i18n/LanguageContext'

function Deposit() {
  const { t } = useLanguage()
  const balance = useBalance()
  // Cambia tras cada depósito aceptado para recargar el historial.
  const [historyKey, setHistoryKey] = useState(0)

  useProfileRefresh()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-velora-text">{t('Deposit')}</h1>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-velora-card px-4 py-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-velora-muted">{t('Balance')}</span>
          <span className="whitespace-nowrap text-sm font-extrabold tracking-wide text-casino-scarlet">
            {balance.format(balance.total)}
          </span>
        </div>
      </div>

      <CashierForm kind="deposit" onCompleted={() => setHistoryKey((value) => value + 1)} />

      <RecentPayments type="recharge" title={t('Last deposits')} refreshKey={historyKey} />
    </div>
  )
}

export default Deposit
