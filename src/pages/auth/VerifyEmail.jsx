import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { resendVerificationRequest, verifyEmailRequest } from '../../api/auth'
import { useAuth } from '../../auth/AuthContext'
import AuthShell from '../../components/auth/AuthShell'
import FormAlert from '../../components/auth/FormAlert'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { useLanguage } from '../../i18n/LanguageContext'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-velora-obsidian px-4 py-3.5 text-sm text-velora-text placeholder-zinc-500 focus:border-velora-red focus:outline-none focus:ring-1 focus:ring-velora-red'

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// El token del enlace es de un solo uso: se envía una única vez por token, aunque la
// página se monte dos veces (StrictMode en desarrollo o volver atrás).
const verifications = new Map()

function verifyOnce(token) {
  if (!verifications.has(token)) verifications.set(token, verifyEmailRequest(token))
  return verifications.get(token)
}

/** Formulario para pedir otro email de verificación (POST /auth/resend-verification). */
function ResendForm({ t, intro }) {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!EMAIL_RULE.test(email.trim())) {
      setError(t('Please enter a valid email address.'))
      return
    }

    setSending(true)

    try {
      await resendVerificationRequest(email.trim())
      setSent(true)
      setEmail('')
    } catch (requestError) {
      setError(requestError?.message || t('An unexpected error occurred.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <p className="mt-3 text-sm leading-relaxed text-velora-muted">{intro}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {sent && (
          <FormAlert type="success">
            {t('If the email exists and is unverified, a verification email has been sent.')}
          </FormAlert>
        )}
        <FormAlert>{error}</FormAlert>

        <label className="block">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-300">{t('Email address')}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={sending}
            placeholder="email@email.com"
            className={inputClass}
          />
        </label>

        <button
          type="submit"
          disabled={sending}
          className="red-gradient-btn flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold uppercase tracking-wider text-velora-text disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
          {sending ? t('Sending...') : t('Resend verification email')}
        </button>
      </form>
    </>
  )
}

/** Comprueba el enlace del email (?token=) en cuanto se abre la página. */
function TokenCheck({ token, t }) {
  const { isAuthenticated, refreshProfile } = useAuth()
  const [state, setState] = useState({ token: null, ok: false, error: null })

  useEffect(() => {
    let active = true

    verifyOnce(token)
      .then(() => {
        if (!active) return
        setState({ token, ok: true, error: null })
        // Con la sesión abierta, el perfil pasa a tener el email confirmado.
        refreshProfile().catch(() => {})
      })
      .catch((error) => {
        if (active) setState({ token, ok: false, error })
      })

    return () => {
      active = false
    }
  }, [token, refreshProfile])

  if (state.token !== token) {
    return <LoadingSpinner label={t('Verifying your email...')} className="mt-10 min-h-[160px]" />
  }

  if (state.ok) {
    return (
      <div className="mt-8 rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-6 text-center">
        <i className="fa-solid fa-circle-check text-3xl text-emerald-400" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-bold text-velora-text">{t('Email verified')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-velora-muted">
          {isAuthenticated ? t('Your email has been verified.') : t('Your email has been verified. You can now log in.')}
        </p>
        <Link
          to={isAuthenticated ? '/account' : '/login'}
          className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-velora-red-light hover:text-velora-text"
        >
          {isAuthenticated ? t('Go to my account') : t('Log in')}
          <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  // Enlace caducado o ya usado: se ofrece pedir otro en la misma pantalla.
  return (
    <>
      <div className="mt-6">
        {/* El servidor responde en inglés; si el texto está en el diccionario, se traduce. */}
        <FormAlert>{t(state.error?.message || 'Invalid or expired verification link.')}</FormAlert>
      </div>
      <ResendForm t={t} intro={t('You can request a new verification link below.')} />
    </>
  )
}

function VerifyEmail() {
  const { t } = useLanguage()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  return (
    <AuthShell showTabs={false} panelClassName="max-w-lg">
      <h1 className="text-2xl font-black uppercase tracking-wide text-velora-text">{t('Email verification')}</h1>

      {token ? (
        <TokenCheck key={token} token={token} t={t} />
      ) : (
        <ResendForm t={t} intro={t("Didn't receive the verification email? Enter your address to resend it.")} />
      )}

      <p className="mt-6 text-center text-xs text-velora-muted">
        <Link to="/login" className="font-semibold text-velora-red-light hover:text-velora-text">
          {t('Back to Login')}
        </Link>
      </p>
    </AuthShell>
  )
}

export default VerifyEmail
