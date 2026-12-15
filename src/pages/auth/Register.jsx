import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { safeNextPath } from '../../auth/redirect'
import AuthShell from '../../components/auth/AuthShell'
import FormAlert from '../../components/auth/FormAlert'
import TurnstileWidget from '../../components/auth/TurnstileWidget'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { useSiteFeatures } from '../../hooks/useSiteFeatures'
import { useLanguage } from '../../i18n/LanguageContext'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-velora-obsidian px-4 py-3.5 text-sm text-velora-text placeholder-zinc-500 focus:border-velora-red focus:outline-none focus:ring-1 focus:ring-velora-red'

const labelClass = 'mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-300'

// Regla de la API (API.md): 8–20 caracteres con al menos una letra y un número.
const PASSWORD_RULE = /^(?=.*[a-zA-Z])(?=.*\d).{8,20}$/
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Register() {
  const { t } = useLanguage()
  const { register, isAuthenticated } = useAuth()
  const { features, loading: featuresLoading } = useSiteFeatures()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  // Código de afiliado (?ref=) y de invitación (?invite=) que llegan en el enlace.
  const ref = searchParams.get('ref') || undefined
  const invite = searchParams.get('invite') || undefined

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaKey, setCaptchaKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Sitios "globales": el registro pide solo usuario y contraseña, sin email.
  const askEmail = !features.access.global
  const turnstile = features.turnstile
  const captchaRequired = Boolean(turnstile.enabled && turnstile.on_register && turnstile.site_key)

  if (isAuthenticated && !submitting) {
    return <Navigate to={next} replace />
  }

  const validate = () => {
    if (!username.trim() || (askEmail && !email.trim()) || !password || !confirmPassword) {
      return t('All fields are required.')
    }
    if (askEmail && !EMAIL_RULE.test(email.trim())) return t('Please enter a valid email address.')
    if (!PASSWORD_RULE.test(password)) {
      return t('Password must be 8-20 characters and contain at least one letter and one number.')
    }
    if (password !== confirmPassword) return t('Passwords do not match.')
    if (!termsAccepted) return t('You must confirm you are 18+ and accept the terms.')
    if (captchaRequired && !captchaToken) return t('Complete the security check.')
    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationError = validate()
    setError(validationError)
    if (validationError) return

    setSubmitting(true)

    try {
      const { loggedIn } = await register({
        username: username.trim(),
        email: askEmail ? email.trim() : undefined,
        password,
        token: captchaToken,
        ref,
        invite,
      })

      if (loggedIn) {
        navigate(next, { replace: true })
      } else {
        navigate('/login', { replace: true, state: { registered: true } })
      }
    } catch (requestError) {
      setError(requestError?.message || t('Could not create the account. Please try again.'))
      setCaptchaToken('')
      setCaptchaKey((key) => key + 1)
      setSubmitting(false)
    }
  }

  return (
    <AuthShell active="register">
      <h1 className="text-4xl font-black uppercase tracking-wide text-velora-text">{t('Join the club.')}</h1>
      <p className="mt-2 text-sm text-velora-muted">{t('Create your account and unlock the full Velora experience.')}</p>

      {featuresLoading ? (
        <LoadingSpinner label={t('Loading...')} className="mt-8 min-h-[320px]" />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <FormAlert>{error}</FormAlert>

          <label className="block">
            <span className={labelClass}>{t('Username')}</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              placeholder={t('Your username')}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </label>

          {askEmail && (
            <label className="block">
              <span className={labelClass}>{t('Email address')}</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="email@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
                className={inputClass}
              />
            </label>
          )}

          <label className="block">
            <span className={labelClass}>{t('Password')}</span>
            <input
              type="password"
              name="new-password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              className={inputClass}
            />
            <span className="mt-1.5 block text-[11px] text-zinc-500">
              {t('8-20 characters, with at least one letter and one number.')}
            </span>
          </label>

          <label className="block">
            <span className={labelClass}>{t('Confirm password')}</span>
            <input
              type="password"
              name="confirm-password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </label>

          <label className="flex items-start gap-2 text-xs text-velora-muted">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(event) => setTermsAccepted(event.target.checked)}
              disabled={submitting}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-velora-obsidian accent-velora-red"
            />
            <span>{t('I confirm I am 18+ and accept the Terms of Service and Privacy Policy.')}</span>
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
            {submitting ? t('Creating account...') : t('Create account')}
          </button>

          <p className="text-center text-xs text-velora-muted">
            {t('Already have an account?')}{' '}
            <Link to="/login" className="font-semibold text-velora-red-light hover:text-velora-text">
              {t('Log in')}
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}

export default Register
