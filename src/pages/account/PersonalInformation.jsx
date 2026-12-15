import { useMemo, useState } from 'react'

import { useAuth } from '../../auth/AuthContext'
import FormAlert from '../../components/auth/FormAlert'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { useToast } from '../../components/ui/ToastContext'
import { countryOptions } from '../../config/countries'
import { useLanguage } from '../../i18n/LanguageContext'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0b0b0f] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-red-500/60 focus:outline-none focus:ring-1 focus:ring-red-500/30 disabled:opacity-60'

const readOnlyClass = `${inputClass} cursor-not-allowed text-zinc-400`

const labelClass = 'mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-400'

// Misma regla de contraseña que el registro y el backend: 8–20, con letra y número.
const PASSWORD_RULE = /^(?=.*[a-zA-Z])(?=.*\d).{8,20}$/
const PHONE_RULE = /^\+?[\d\s()-]{6,20}$/

const text = (value) => (value === null || value === undefined ? '' : String(value))

/** La fecha del perfil para un <input type="date"> (solo formato AAAA-MM-DD). */
function toDateInput(value) {
  const match = text(value).match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : ''
}

function SaveButton({ saving, t }) {
  return (
    <div className="flex justify-end pt-2">
      <button type="submit" disabled={saving} className="account-btn-primary disabled:cursor-not-allowed disabled:opacity-60">
        <i className={saving ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-floppy-disk'} aria-hidden="true" />
        {saving ? t('Saving...') : t('Save')}
      </button>
    </div>
  )
}

/** Perfil: usuario y email (solo lectura), nombre, apellidos y cambio de contraseña. */
function ProfileForm({ user, t }) {
  const { updateProfile } = useAuth()
  const toast = useToast()
  const initial = { firstName: text(user.FirstName), lastName: text(user.LastName) }
  const [firstName, setFirstName] = useState(initial.firstName)
  const [lastName, setLastName] = useState(initial.lastName)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setNotice(null)

    const payload = {}
    if (firstName.trim() !== initial.firstName) payload.first_name = firstName.trim()
    if (lastName.trim() !== initial.lastName) payload.last_name = lastName.trim()

    const changingPassword = Boolean(newPassword || confirmPassword)

    if (changingPassword) {
      if (!currentPassword) {
        setNotice({ type: 'error', text: t('You must enter your current password to change it.') })
        return
      }
      if (!PASSWORD_RULE.test(newPassword)) {
        setNotice({ type: 'error', text: t('Password must be 8-20 characters and contain at least one letter and one number.') })
        return
      }
      if (newPassword !== confirmPassword) {
        setNotice({ type: 'error', text: t('Passwords do not match.') })
        return
      }
      payload.password = currentPassword
      payload.new_pwd = newPassword
      payload.conf_new_pwd = confirmPassword
    }

    if (Object.keys(payload).length === 0) {
      setNotice({ type: 'info', text: t('There are no changes to save.') })
      return
    }

    setSaving(true)

    try {
      await updateProfile(payload)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success({
        title: changingPassword ? t('Password updated') : t('Profile updated'),
        closeLabel: t('Close'),
      })
    } catch (error) {
      setNotice({ type: 'error', text: error?.message || t('An unexpected error occurred.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
      <FormAlert type={notice?.type}>{notice?.text}</FormAlert>

      <label className="block">
        <span className={labelClass}>{t('Username')}</span>
        <input type="text" value={text(user.Username)} readOnly aria-readonly="true" className={readOnlyClass} />
      </label>

      <label className="block">
        <span className={labelClass}>Email</span>
        <input type="email" value={text(user.Email)} readOnly aria-readonly="true" placeholder="—" className={readOnlyClass} />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{t('First name')}</span>
          <input
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            disabled={saving}
            maxLength={100}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t('Last name')}</span>
          <input
            type="text"
            autoComplete="family-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            disabled={saving}
            maxLength={100}
            className={inputClass}
          />
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>{t('Current password')}</span>
        <input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          disabled={saving}
          className={inputClass}
        />
        <span className="mt-1 block text-[11px] text-zinc-500">{t('Only needed if you are changing your password.')}</span>
      </label>

      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{t('New password')}</span>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            disabled={saving}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t('Confirm new password')}</span>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={saving}
            className={inputClass}
          />
        </label>
      </div>

      <SaveButton saving={saving} t={t} />
    </form>
  )
}

/** Datos personales: fecha de nacimiento, teléfono, país, ciudad y dirección. */
function PersonalDataForm({ user, t, language }) {
  const { updateProfile } = useAuth()
  const toast = useToast()
  const initial = {
    birthDate: toDateInput(user.BirthDate),
    phone: text(user.Phone),
    country: text(user.Country),
    city: text(user.City),
    address: text(user.Address),
  }
  const [values, setValues] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  // Lista de países; si el perfil guarda un valor que no está en ella, se conserva.
  const countries = useMemo(() => {
    const list = countryOptions(language)
    const current = text(user.Country)
    return current && !list.some((option) => option.value === current) ? [{ value: current, label: current }, ...list] : list
  }, [language, user.Country])

  const today = new Date().toISOString().slice(0, 10)
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setNotice(null)

    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))

    if (trimmed.birthDate && trimmed.birthDate > today) {
      setNotice({ type: 'error', text: t('The birth date cannot be in the future.') })
      return
    }
    if (trimmed.phone && !PHONE_RULE.test(trimmed.phone)) {
      setNotice({ type: 'error', text: t('Enter a valid phone number, with the country prefix.') })
      return
    }

    // Solo se envía lo que ha cambiado: un dato guardado en otro formato no se pisa.
    const fields = { birthDate: 'birth_date', phone: 'phone', country: 'country', city: 'city', address: 'address' }
    const payload = {}
    Object.entries(fields).forEach(([key, apiKey]) => {
      if (trimmed[key] !== initial[key]) payload[apiKey] = trimmed[key]
    })

    if (Object.keys(payload).length === 0) {
      setNotice({ type: 'info', text: t('There are no changes to save.') })
      return
    }

    setSaving(true)

    try {
      await updateProfile(payload)
      toast.success({ title: t('Information updated'), closeLabel: t('Close') })
    } catch (error) {
      setNotice({ type: 'error', text: error?.message || t('An unexpected error occurred.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
      <FormAlert type={notice?.type}>{notice?.text}</FormAlert>

      <label className="block">
        <span className={labelClass}>{t('Birth date')}</span>
        <input
          type="date"
          autoComplete="bday"
          max={today}
          value={values.birthDate}
          onChange={set('birthDate')}
          disabled={saving}
          className={`${inputClass} [color-scheme:dark]`}
        />
      </label>

      <label className="block">
        <span className={labelClass}>{t('Phone')}</span>
        <input
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+34 612 345 678"
          value={values.phone}
          onChange={set('phone')}
          disabled={saving}
          maxLength={20}
          className={inputClass}
        />
        <span className="mt-1 block text-[11px] text-zinc-500">{t('Include the country prefix.')}</span>
      </label>

      <label className="block">
        <span className={labelClass}>{t('Country')}</span>
        <select value={values.country} onChange={set('country')} disabled={saving} className={`${inputClass} cursor-pointer`}>
          <option value="">{t('Select country')}</option>
          {countries.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className={labelClass}>{t('City')}</span>
        <input
          type="text"
          autoComplete="address-level2"
          value={values.city}
          onChange={set('city')}
          disabled={saving}
          maxLength={100}
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className={labelClass}>{t('Address')}</span>
        <input
          type="text"
          autoComplete="street-address"
          value={values.address}
          onChange={set('address')}
          disabled={saving}
          maxLength={255}
          className={inputClass}
        />
      </label>

      <SaveButton saving={saving} t={t} />
    </form>
  )
}

function PersonalInformation() {
  const { t, language } = useLanguage()
  const { user } = useAuth()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-black uppercase tracking-wide text-white">
          <i className="fa-regular fa-user text-casino-scarlet" aria-hidden="true" />
          {t('Personal information')}
        </h1>
        <p className="mt-3 text-sm text-zinc-400">{t('Keep your account details up to date.')}</p>
      </div>

      {!user ? (
        <LoadingSpinner label={t('Loading...')} className="min-h-[300px]" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/[0.08] bg-[#0f1015] p-6">
            <h2 className="flex items-center gap-3 border-b border-white/[0.06] pb-4 text-base font-bold text-white">
              <i className="fa-solid fa-lock text-zinc-300" aria-hidden="true" />
              {t('User profile')}
            </h2>
            {/* La key rellena el formulario de nuevo si cambia la cuenta. */}
            <ProfileForm key={user.Id ?? user.Username} user={user} t={t} />
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#0f1015] p-6">
            <h2 className="flex items-center gap-3 border-b border-white/[0.06] pb-4 text-base font-bold text-white">
              <i className="fa-regular fa-user text-zinc-300" aria-hidden="true" />
              {t('Personal data')}
            </h2>
            <PersonalDataForm key={user.Id ?? user.Username} user={user} t={t} language={language} />
          </section>
        </div>
      )}
    </div>
  )
}

export default PersonalInformation
