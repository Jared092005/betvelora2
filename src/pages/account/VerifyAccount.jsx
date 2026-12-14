import { useState } from 'react'

import { useLanguage } from '../../i18n/LanguageContext'

const documentTypes = [
  'Identity document (ID / Passport)',
  'Proof of address (utility bill / bank statement)',
  'Selfie with ID',
]

const documentCards = [
  {
    title: 'Identity document (ID / Passport)',
    description: 'Front and back, all four corners visible.',
    icon: 'fa-regular fa-id-card',
  },
  {
    title: 'Proof of address (utility bill / bank statement)',
    description: 'Issued within the last 3 months.',
    icon: 'fa-solid fa-house-chimney',
  },
  {
    title: 'Selfie with ID',
    description: 'Your face and the document in the same photo.',
    icon: 'fa-solid fa-camera',
  },
]

function VerifyAccount() {
  const { t } = useLanguage()
  const [documentType, setDocumentType] = useState(documentTypes[0])
  const [fileName, setFileName] = useState('')

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-black uppercase tracking-wide text-white">{t('Account verification (KYC)')}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-400">
            <i className="fa-regular fa-circle-xmark text-[10px]" aria-hidden="true" />
            {t('Unverified')}
          </span>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
          {t('To comply with regulations, we need to verify your identity. Please upload the following documents.')}
        </p>
      </div>

      {/*
        Con la barra lateral de la cuenta al lado, en lg y xl no caben dos columnas sin
        cortar textos: documentos y formulario van uno debajo del otro, y solo se ponen
        lado a lado desde 2xl.
      */}
      <div className="grid gap-6 2xl:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.08] bg-[#0f1015] p-5 lg:p-7 2xl:col-span-3">
          <h2 className="text-base font-bold text-white">{t('Required documents')}</h2>

          <ul className="mt-5 space-y-3">
            {documentCards.map((document) => (
              <li
                key={document.title}
                className="flex items-start gap-4 rounded-xl border border-white/[0.08] bg-[#14151b] p-4 sm:items-center sm:p-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-casino-scarlet/30 bg-casino-scarlet/10 text-casino-scarlet">
                  <i className={`${document.icon} text-base`} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold leading-snug text-white">{t(document.title)}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">{t(document.description)}</p>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold text-zinc-400">
                  {t('Not uploaded')}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="rounded-2xl border border-white/[0.08] bg-[#0f1015] p-5 lg:p-7 2xl:col-span-2">
          <h2 className="text-base font-bold text-white">{t('Upload a document')}</h2>

          <form
            onSubmit={(event) => event.preventDefault()}
            className="mt-5 grid gap-5 xl:grid-cols-2 2xl:grid-cols-1"
          >
            <label className="block min-w-0">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                {t('Document type')}
              </span>
              <select
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value)}
                className="h-[46px] w-full cursor-pointer truncate rounded-xl border border-white/[0.09] bg-[#090a0d] px-3.5 text-sm text-white focus:border-casino-scarlet focus:outline-none focus:ring-1 focus:ring-casino-scarlet"
              >
                {documentTypes.map((type) => (
                  <option key={type} value={type}>
                    {t(type)}
                  </option>
                ))}
              </select>
            </label>

            <div className="min-w-0">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-zinc-400">{t('File')}</span>
              <label className="flex h-[46px] cursor-pointer items-stretch overflow-hidden rounded-xl border border-white/[0.09] bg-[#090a0d] transition hover:border-white/20">
                <span className="flex shrink-0 items-center whitespace-nowrap bg-casino-scarlet px-4 text-xs font-bold text-white">
                  {t('Choose file')}
                </span>
                <span className="flex min-w-0 flex-1 items-center truncate px-3 text-xs text-zinc-400" title={fileName || undefined}>
                  <span className="truncate">{fileName || t('No file selected')}</span>
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="sr-only"
                  onChange={(event) => setFileName(event.target.files?.[0]?.name ?? '')}
                />
              </label>
              <p className="mt-2 text-[11px] text-zinc-500">{t('JPG, PNG or PDF, up to 5 MB.')}</p>
            </div>

            <button
              type="submit"
              className="account-btn-primary w-full xl:col-span-2 2xl:col-span-1"
            >
              <i className="fa-solid fa-arrow-up-from-bracket" aria-hidden="true" />
              {t('Upload document')}
            </button>

            <p className="text-[11px] leading-relaxed text-zinc-500 xl:col-span-2 2xl:col-span-1">
              {t('Documents are reviewed manually and may take up to 72 hours.')}
            </p>
          </form>
        </aside>
      </div>
    </div>
  )
}

export default VerifyAccount
