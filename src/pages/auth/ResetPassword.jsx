import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { forgotPasswordRequest, resetPasswordRequest } from '../../api/auth'
import AuthShell from '../../components/auth/AuthShell'
import FormAlert from '../../components/auth/FormAlert'
import { useLanguage } from '../../i18n/LanguageContext'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-velora-obsidian px-4 py-3.5 text-sm text-velora-text placeholder-zinc-500 focus:border-velora-red focus:outline-none focus:ring-1 focus:ring-velora-red'

const labelClass = 'mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-300'

const PASSWORD_RULE = /^(?=.*[a-zA-Z])(?=.*\d).{8,20}$/

function SubmitButton({ submitting, label, busyLabel }) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="red-gradient-btn flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold uppercase tracking-wider text-velora-text disabled:cursor-not-allowed disabled:opacity-60"
    >
      {submitting && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
      {submitting ? busyLabel : label}
    </button>
  )
}

function DoneCard({ icon, title, text, t }) {
  return (
    <div className="mt-8 rounded-2xl border border-velora-red/20 bg-velora-red/8 p-6 text-center">
      <i className={`${icon} text-3xl text-velora-red-light`} aria-hidden="true" />
      <h2 className="mt-4 text-lg font-bold text-velora-text">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-velora-muted">{text}</p>
      <Link
        to="/login"
        className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-velora-red-light hover:text-velora-text"
      >
        {t('Back to Login')}
        <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
      </Link>
    </div>
  )
}

/** Paso 1: pedir el enlace de recuperación por email (POST /auth/forgot-password). */
function RequestLinkForm({ t }) {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!email.trim()) {
      setError(t('Enter your email address.'))
      return
    }

    setSubmitting(true)

    try {
      await forgotPasswordRequest(email.trim())
      setSubmitted(true)
    } catch (requestError) {
      setError(requestError?.message || t('Could not send the link. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <DoneCard
        t={t}
        icon="fa-regular fa-envelope"
        title={t('Check your email')}
        text={t('If an account exists for that email, we sent a reset link.')}
      />
    )
  }

  return (
    <>
      <p className="mt-3 text-sm leading-relaxed text-velora-muted">
        {t('Enter your email address and we will send you a link to reset your password.')}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <FormAlert>{error}</FormAlert>

        <label className="block">
          <span className={labelClass}>{t('Email address')}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            placeholder="email@email.com"
            className={inputClass}
          />
        </label>

        <SubmitButton submitting={submitting} label={t('Send reset link')} busyLabel={t('Sending...')} />
      </form>

      <p className="mt-6 text-center text-xs text-velora-muted">
        {t('Remembered your password?')}{' '}
        <Link to="/login" className="font-semibold text-velora-red-light hover:text-velora-text">
          {t('Back to Login')}
        </Link>
      </p>
    </>
  )
}

/** Paso 2: nueva contraseña con el token del enlace (POST /auth/reset-password). */
function NewPasswordForm({ token, t }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!PASSWORD_RULE.test(password)) {
      setError(t('Password must be 8-20 characters and contain at least one letter and one number.'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('Passwords do not match.'))
      return
    }

    setSubmitting(true)

    try {
      await resetPasswordRequest({ token, password, passwordConfirmation: confirmPassword })
      setDone(true)
    } catch (requestError) {
      setError(requestError?.message || t('Could not update the password. The link may have expired.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <DoneCard
        t={t}
        icon="fa-solid fa-lock"
        title={t('Password updated')}
        text={t('You can now log in with your new password.')}
      />
    )
  }

  return (
    <>
      <p className="mt-3 text-sm leading-relaxed text-velora-muted">{t('Choose a new password for your account.')}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <FormAlert>{error}</FormAlert>

        <label className="block">
          <span className={labelClass}>{t('New password')}</span>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            placeholder="••••••••"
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
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={submitting}
            placeholder="••••••••"
            className={inputClass}
          />
        </label>

        <SubmitButton submitting={submitting} label={t('Update password')} busyLabel={t('Saving...')} />
      </form>
    </>
  )
}

function ResetPassword() {
  const { t } = useLanguage()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  return (
    <AuthShell showTabs={false} panelClassName="max-w-lg">
      <h1 className="text-2xl font-black uppercase tracking-wide text-velora-text">{t('Reset your password')}</h1>
      {token ? <NewPasswordForm token={token} t={t} /> : <RequestLinkForm t={t} />}
    </AuthShell>
  )
}

export default ResetPassword
