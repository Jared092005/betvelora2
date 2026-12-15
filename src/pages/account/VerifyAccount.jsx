import { useEffect, useRef, useState } from 'react'

import { DOCUMENT_TYPES, fetchVerification, uploadVerificationDocument } from '../../api/account'
import FormAlert from '../../components/auth/FormAlert'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { useToast } from '../../components/ui/ToastContext'
import { useLanguage } from '../../i18n/LanguageContext'

// Mismos tipos y claves que el frontend oficial (identity / address / selfie).
const DOCUMENTS = {
  identity: {
    title: 'Identity document (ID / Passport)',
    description: 'Front and back, all four corners visible.',
    icon: 'fa-regular fa-id-card',
  },
  address: {
    title: 'Proof of address (utility bill / bank statement)',
    description: 'Issued within the last 3 months.',
    icon: 'fa-solid fa-house-chimney',
  },
  selfie: {
    title: 'Selfie with ID',
    description: 'Your face and the document in the same photo.',
    icon: 'fa-solid fa-camera',
  },
}

const STATUS = {
  unverified: { label: 'Unverified', icon: 'fa-regular fa-circle-xmark', className: 'border-white/10 bg-white/[0.04] text-velora-muted' },
  not_uploaded: { label: 'Not uploaded', icon: null, className: 'border-white/10 bg-white/[0.04] text-velora-muted' },
  pending: { label: 'Under review', icon: 'fa-regular fa-clock', className: 'border-amber-500/30 bg-amber-950/30 text-amber-300' },
  verified: { label: 'Verified', icon: 'fa-solid fa-circle-check', className: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300' },
  rejected: { label: 'Rejected', icon: 'fa-solid fa-circle-xmark', className: 'border-red-500/30 bg-red-950/30 text-red-300' },
}

const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf']
const MAX_FILE_BYTES = 5 * 1024 * 1024

function StatusBadge({ status, t }) {
  const config = STATUS[status] ?? STATUS.unverified

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-semibold ${config.className}`}
    >
      {config.icon && <i className={`${config.icon} text-[10px]`} aria-hidden="true" />}
      {t(config.label)}
    </span>
  )
}

function VerifyAccount() {
  const { t } = useLanguage()
  const toast = useToast()
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState({ key: null, status: 'unverified', documents: [], error: null })
  const [documentType, setDocumentType] = useState(DOCUMENT_TYPES[0])
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [formError, setFormError] = useState('')
  const fileInputRef = useRef(null)
  const formRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchVerification({ signal: controller.signal })
      .then((result) => setState({ key: nonce, ...result, error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setState({ key: nonce, status: 'unverified', documents: [], error })
      })

    return () => controller.abort()
  }, [nonce])

  const loading = state.key !== nonce
  const verified = state.status === 'verified'
  const documentStatus = (type) => state.documents.find((document) => document.type === type)?.status ?? 'not_uploaded'

  const chooseFile = (event) => {
    const picked = event.target.files?.[0] ?? null
    setFormError('')

    if (!picked) {
      setFile(null)
      return
    }

    const extension = picked.name.split('.').pop()?.toLowerCase() ?? ''

    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      setFile(null)
      event.target.value = ''
      setFormError(t('The file must be JPG, PNG or PDF.'))
      return
    }

    if (picked.size > MAX_FILE_BYTES) {
      setFile(null)
      event.target.value = ''
      setFormError(t('The file is larger than 5 MB.'))
      return
    }

    setFile(picked)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!file) {
      setFormError(t('Please select a file.'))
      return
    }

    setUploading(true)

    try {
      await uploadVerificationDocument({ file, type: documentType })
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setNonce((value) => value + 1)
      toast.success({
        title: t('Document uploaded'),
        message: t('It will be reviewed shortly.'),
        closeLabel: t('Close'),
      })
    } catch (error) {
      setFormError(error?.message || t('An unexpected error occurred.'))
    } finally {
      setUploading(false)
    }
  }

  // Tocar un documento pendiente lo deja elegido en el formulario de subida.
  const pickDocument = (type) => {
    setDocumentType(type)
    setFormError('')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-black uppercase tracking-wide text-velora-text">{t('Account verification (KYC)')}</h1>
          {!loading && !state.error && <StatusBadge status={state.status} t={t} />}
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-velora-muted">
          {t('To comply with regulations, we need to verify your identity. Please upload the following documents.')}
        </p>
      </div>

      {state.status === 'rejected' && (
        <FormAlert>{t('One or more of your documents were rejected. Please upload them again.')}</FormAlert>
      )}

      {/*
        Con la barra lateral de la cuenta al lado, en lg y xl no caben dos columnas sin
        cortar textos: documentos y formulario van uno debajo del otro, y solo se ponen
        lado a lado desde 2xl.
      */}
      <div className="grid gap-6 2xl:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.08] bg-velora-card p-5 lg:p-7 2xl:col-span-3">
          <h2 className="text-base font-bold text-velora-text">{t('Required documents')}</h2>

          {loading ? (
            <LoadingSpinner label={t('Loading...')} className="min-h-[240px]" />
          ) : state.error ? (
            <div className="mt-5 space-y-4">
              <FormAlert>{state.error.message || t('Could not load your verification status.')}</FormAlert>
              <button type="button" onClick={() => setNonce((value) => value + 1)} className="account-btn-secondary">
                <i className="fa-solid fa-rotate-right" aria-hidden="true" />
                {t('Try again')}
              </button>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {DOCUMENT_TYPES.map((type) => {
                const document = DOCUMENTS[type]
                const status = documentStatus(type)
                const canUpload = !verified && status !== 'verified' && status !== 'pending'

                const body = (
                  <>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-casino-scarlet/30 bg-casino-scarlet/10 text-casino-scarlet">
                      <i className={`${document.icon} text-base`} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold leading-snug text-velora-text">{t(document.title)}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-zinc-500">{t(document.description)}</span>
                    </span>
                    <StatusBadge status={status} t={t} />
                  </>
                )

                const rowClass =
                  'flex w-full items-start gap-4 rounded-xl border bg-velora-charcoal p-4 text-left sm:items-center sm:p-5'

                return (
                  <li key={type}>
                    {canUpload ? (
                      <button
                        type="button"
                        onClick={() => pickDocument(type)}
                        aria-label={`${t('Upload')}: ${t(document.title)}`}
                        className={`${rowClass} cursor-pointer transition ${
                          documentType === type ? 'border-casino-scarlet/50' : 'border-white/[0.08] hover:border-white/20'
                        }`}
                      >
                        {body}
                      </button>
                    ) : (
                      <div className={`${rowClass} border-white/[0.08]`}>{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside ref={formRef} className="rounded-2xl border border-white/[0.08] bg-velora-card p-5 lg:p-7 2xl:col-span-2">
          <h2 className="text-base font-bold text-velora-text">{t('Upload a document')}</h2>

          {verified ? (
            <div className="mt-5">
              <FormAlert type="success">{t('Your account is verified. No further documents are needed.')}</FormAlert>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-5 xl:grid-cols-2 2xl:grid-cols-1">
              <label className="block min-w-0">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-velora-muted">
                  {t('Document type')}
                </span>
                <select
                  value={documentType}
                  onChange={(event) => setDocumentType(event.target.value)}
                  disabled={uploading}
                  className="h-[46px] w-full cursor-pointer truncate rounded-xl border border-white/[0.09] bg-velora-black px-3.5 text-sm text-velora-text focus:border-casino-scarlet focus:outline-none focus:ring-1 focus:ring-casino-scarlet"
                >
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(DOCUMENTS[type].title)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="min-w-0">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-velora-muted">{t('File')}</span>
                <label className="flex h-[46px] cursor-pointer items-stretch overflow-hidden rounded-xl border border-white/[0.09] bg-velora-black transition hover:border-white/20 has-[:focus-visible]:border-casino-scarlet">
                  <span className="flex shrink-0 items-center whitespace-nowrap bg-casino-scarlet px-4 text-xs font-bold text-velora-text">
                    {t('Choose file')}
                  </span>
                  <span className="flex min-w-0 flex-1 items-center px-3 text-xs text-velora-muted" title={file?.name}>
                    <span className="truncate">{file?.name || t('No file selected')}</span>
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    disabled={uploading}
                    className="sr-only"
                    onChange={chooseFile}
                  />
                </label>
                <p className="mt-2 text-[11px] text-zinc-500">{t('JPG, PNG or PDF, up to 5 MB.')}</p>
              </div>

              {formError && (
                <div className="xl:col-span-2 2xl:col-span-1">
                  <FormAlert>{formError}</FormAlert>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="account-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 xl:col-span-2 2xl:col-span-1"
              >
                <i className={`fa-solid ${uploading ? 'fa-spinner fa-spin' : 'fa-arrow-up-from-bracket'}`} aria-hidden="true" />
                {uploading ? t('Uploading...') : t('Upload document')}
              </button>

              <p className="text-[11px] leading-relaxed text-zinc-500 xl:col-span-2 2xl:col-span-1">
                {t('Documents are reviewed manually and may take up to 72 hours.')}
              </p>
            </form>
          )}
        </aside>
      </div>
    </div>
  )
}

export default VerifyAccount
