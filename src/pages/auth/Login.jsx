import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { safeNextPath } from '../../auth/redirect'
import AuthShell from '../../components/auth/AuthShell'
import FormAlert from '../../components/auth/FormAlert'
import TurnstileWidget from '../../components/auth/TurnstileWidget'
import { useSiteFeatures } from '../../hooks/useSiteFeatures'
import { useLanguage } from '../../i18n/LanguageContext'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-velora-obsidian px-4 py-3.5 text-sm text-velora-text placeholder-zinc-500 focus:border-velora-red focus:outline-none focus:ring-1 focus:ring-velora-red'

function Login() {
  const { t } = useLanguage()
  const { login, isAuthenticated, endReason, clearEndReason } = useAuth()
  const { features } = useSiteFeatures()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  // Motivo con el que se llegó aquí; se lee una vez y se limpia del contexto.
  const [sessionExpired] = useState(endReason === 'expired')
  const justRegistered = Boolean(location.state?.registered)

  const turnstile = features.turnstile
  const captchaRequired = Boolean(turnstile.enabled && turnstile.on_login && turnstile.site_key)

  useEffect(() => {
    if (endReason) clearEndReason()
  }, [endReason, clearEndReason])

  if (isAuthenticated && !submitting) {
    return <Navigate to={next} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError(t('Enter your username or email and your password.'))
      return
    }

    if (captchaRequired && !captchaToken) {
      setError(t('Complete the security check.'))
      return
    }

    setSubmitting(true)

    try {
      await login({ username: username.trim(), password, token: captchaToken })
      navigate(next, { replace: true, state: location.state?.returnState ?? undefined })
    } catch (requestError) {
      setError(requestError?.message || t('Could not log in. Please try again.'))
      // El token de Turnstile es de un solo uso: se pide uno nuevo.
      setCaptchaToken('')
      setCaptchaKey((key) => key + 1)
      setSubmitting(false)
    }
  }

  return (
    <AuthShell active="login">
      <h1 className="text-4xl font-black uppercase tracking-wide text-velora-text">{t('Welcome back.')}</h1>
      <p className="mt-2 text-sm text-velora-muted">{t('Enter your credentials to access the high-stakes lobby.')}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {sessionExpired && (
          <FormAlert type="info">{t('Your session has ended. Please log in again.')}</FormAlert>
        )}
        {justRegistered && (
          <FormAlert type="success">{t('Account created. You can now log in.')}</FormAlert>
        )}
        <FormAlert>{error}</FormAlert>

        <label className="block">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-300">
            {t('Email or username')}
          </span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            placeholder="email@email.com"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={submitting}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-zinc-300">
            {t('Password')}
            <Link
              to="/reset-password"
              className="text-[11px] font-bold normal-case tracking-normal text-velora-red-light hover:text-velora-text"
            >
              {t('Forgot?')}
            </Link>
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            className={inputClass}
          />
        </label>

        {captchaRequired && (
          <TurnstileWidget key={captchaKey} siteKey={turnstile.site_key} onToken={setCaptchaToken} />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="red-gradient-btn flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold uppercase tracking-wider text-velora-text disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
          {submitting ? t('Logging in...') : t('Enter the lobby')}
        </button>

        <p className="text-center text-xs text-velora-muted">
          <Link to="/verify-email" className="font-semibold text-zinc-300 underline-offset-4 hover:text-velora-text hover:underline">
            {t("Didn't receive the verification email?")}
          </Link>
        </p>

        <p className="text-center text-xs leading-relaxed text-velora-muted">
          By entering, you confirm you are 18+ and agree to our{' '}
          <span className="text-velora-red-light">Terms of Service</span> and{' '}
          <span className="text-velora-red-light">Privacy Policy</span>.
        </p>
      </form>
    </AuthShell>
  )
}

export default Login
