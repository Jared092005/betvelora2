import { Link } from 'react-router-dom'

import { usePlayerLocale } from '../../hooks/usePlayerLocale'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatMoney } from '../../utils/money'
import FormAlert from '../auth/FormAlert'
import LoadingSpinner from '../spinners/LoadingSpinner'

/**
 * Un monedero por moneda, con su saldo. El activo va marcado; uno congelado (moneda
 * que el sitio ya no permite o desactivada por soporte) conserva su saldo a la vista,
 * en gris y sin acciones.
 */
function WalletsList() {
  const { t, language } = useLanguage()
  const { locale, error } = usePlayerLocale()

  if (!locale) {
    return error ? (
      <div className="mt-6">
        <FormAlert>{t('Could not load your wallets.')}</FormAlert>
      </div>
    ) : (
      <LoadingSpinner label={t('Loading...')} className="min-h-[160px]" />
    )
  }

  const wallets = Array.isArray(locale.currency?.wallets) ? locale.currency.wallets : []
  const available = Array.isArray(locale.currency?.allowed) ? locale.currency.allowed : []

  if (wallets.length === 0) return <p className="mt-6 text-sm text-velora-muted">{t('You have no wallets yet.')}</p>

  return (
    <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {wallets.map((wallet) => {
        const frozen = wallet.enabled === false || !available.includes(wallet.currency)

        return (
          <li
            key={wallet.currency}
            aria-disabled={frozen || undefined}
            className={`flex flex-col gap-3 rounded-xl border p-4 ${
              wallet.active ? 'border-velora-red/50 bg-velora-red/[0.06]' : 'border-white/[0.08] bg-black/20'
            } ${frozen ? 'opacity-55' : ''}`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-black uppercase tracking-widest text-zinc-300">{wallet.currency}</span>
              {wallet.active && (
                <span className="rounded-full bg-velora-red px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-velora-text">
                  {t('Active')}
                </span>
              )}
            </div>
            <span className="text-xl font-black text-velora-text">{formatMoney(wallet.balance, wallet.currency, language)}</span>
            {frozen ? (
              <span className="text-[11px] text-zinc-500">{t('Frozen: not available on this site')}</span>
            ) : (
              Number(wallet.balance) > 0 && (
                <Link
                  to={`/account/others/conversions?from=${encodeURIComponent(wallet.currency)}`}
                  className="inline-flex w-fit items-center gap-2 text-xs font-bold text-zinc-300 transition-colors hover:text-velora-text"
                >
                  <i className="fa-solid fa-right-left text-velora-red" aria-hidden="true" />
                  {t('Convert')}
                </Link>
              )
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default WalletsList
