import { useEffect, useRef, useState } from 'react'

import { fetchMessage, fetchMessages } from '../../api/account'
import LoadingSpinner from '../../components/spinners/LoadingSpinner'
import { notifyMessagesRead } from '../../hooks/useUnreadMessages'
import { useLanguage } from '../../i18n/LanguageContext'

const PER_PAGE = 20

function formatDate(value, language) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value ?? ''
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function AccountMessages() {
  const { t, language } = useLanguage()
  const [page, setPage] = useState(1)
  const [nonce, setNonce] = useState(0)
  const requestKey = `${page}-${nonce}`
  const [inbox, setInbox] = useState({ key: null, items: [], total: 0, totalPages: 1, error: null })
  // Mensaje abierto: { id, loading, data, error }.
  const [reader, setReader] = useState(null)
  const readerRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchMessages({ page, limit: PER_PAGE, signal: controller.signal })
      .then((result) => setInbox({ key: requestKey, ...result, error: null }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        // Una carga fallida NO es una bandeja vacía: se dice cuál de las dos es.
        setInbox({ key: requestKey, items: [], total: 0, totalPages: 1, error })
      })

    return () => controller.abort()
  }, [page, requestKey])

  const loading = inbox.key !== requestKey

  const openMessage = async (message) => {
    setReader({ id: message.id, loading: true, data: message, error: null })

    try {
      const data = await fetchMessage(message.id)
      setReader({ id: message.id, loading: false, data: { ...message, ...data }, error: null })

      // Abrirlo lo marca como leído en el servidor: se refleja en la lista y en el contador.
      if (!message.read) {
        setInbox((current) => ({
          ...current,
          items: current.items.map((item) => (item.id === message.id ? { ...item, read: true } : item)),
        }))
        notifyMessagesRead()
      }
    } catch (error) {
      setReader({ id: message.id, loading: false, data: message, error })
    }

    // En móvil el lector sustituye a la lista: se lleva el foco a él.
    window.requestAnimationFrame(() => readerRef.current?.focus())
  }

  const unreadCount = inbox.items.filter((item) => !item.read).length

  let list

  if (loading) {
    list = <LoadingSpinner label={t('Loading...')} className="min-h-[300px]" />
  } else if (inbox.error) {
    list = (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 p-6 text-center">
        <i className="fa-solid fa-triangle-exclamation text-3xl text-casino-scarlet" aria-hidden="true" />
        <p className="text-sm text-velora-muted">{inbox.error.message || t('Could not load your messages.')}</p>
        <button type="button" onClick={() => setNonce((value) => value + 1)} className="account-btn-secondary">
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          {t('Try again')}
        </button>
      </div>
    )
  } else if (inbox.items.length === 0) {
    list = (
      <div className="relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,color-mix(in_srgb,var(--color-velora-red)_18%,transparent),transparent_55%)]" />
        <div className="relative z-10 flex flex-col items-center">
          <i className="fa-regular fa-envelope text-6xl text-[#a78bfa]" aria-hidden="true" />
          <h2 className="mt-6 text-3xl font-bold text-velora-text">{t('No messages')}</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-velora-muted">
            {t('No messages at the moment. Account notifications, exclusive bonuses and casino news will appear here.')}
          </p>
        </div>
      </div>
    )
  } else {
    list = (
      <>
        <ul className="divide-y divide-white/[0.05]">
          {inbox.items.map((message) => {
            const active = reader?.id === message.id

            return (
              <li key={message.id}>
                <button
                  type="button"
                  onClick={() => openMessage(message)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full cursor-pointer items-start gap-3 px-5 py-4 text-left transition ${
                    active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${message.read ? 'bg-transparent' : 'bg-velora-red'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm ${message.read ? 'font-medium text-zinc-300' : 'font-bold text-velora-text'}`}>
                      {message.subject || t('(No subject)')}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-zinc-500">{formatDate(message.created_at, language)}</span>
                  </span>
                  {!message.read && <span className="sr-only">{t('Unread')}</span>}
                </button>
              </li>
            )
          })}
        </ul>

        {inbox.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 text-xs text-velora-muted">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1}
              className="cursor-pointer rounded-full px-3 py-1.5 font-semibold transition hover:bg-white/5 hover:text-velora-text disabled:cursor-not-allowed disabled:opacity-40"
            >
              <i className="fa-solid fa-chevron-left mr-1.5" aria-hidden="true" />
              {t('Previous')}
            </button>
            <span>
              {t('Page')} {page} / {inbox.totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(inbox.totalPages, value + 1))}
              disabled={page >= inbox.totalPages}
              className="cursor-pointer rounded-full px-3 py-1.5 font-semibold transition hover:bg-white/5 hover:text-velora-text disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t('Next')}
              <i className="fa-solid fa-chevron-right ml-1.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </>
    )
  }

  const hasMessages = !loading && !inbox.error && inbox.items.length > 0

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-6">
        <h1 className="flex items-center gap-3 text-2xl font-black uppercase tracking-wide text-velora-text">
          <i className="fa-regular fa-envelope text-velora-red" aria-hidden="true" />
          {t('Messages').toUpperCase()}
        </h1>
        {hasMessages && (
          <p className="text-xs text-velora-muted">
            {inbox.total} {t('messages')}
            {unreadCount > 0 && (
              <>
                {' · '}
                <span className="font-bold text-velora-text">{unreadCount}</span> {t('unread')}
              </>
            )}
          </p>
        )}
      </div>

      <div className={`mt-8 grid gap-6 ${hasMessages ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}`}>
        {/* En móvil, con un mensaje abierto, el lector sustituye a la lista. */}
        <section
          className={`overflow-hidden rounded-2xl border border-white/10 bg-velora-obsidian ${reader ? 'hidden lg:block' : ''}`}
        >
          {list}
        </section>

        {hasMessages && (
          <section
            ref={readerRef}
            tabIndex={-1}
            aria-live="polite"
            className={`min-h-[300px] rounded-2xl border border-white/10 bg-velora-obsidian p-6 focus:outline-none ${
              reader ? '' : 'hidden lg:flex lg:items-center lg:justify-center'
            }`}
          >
            {reader ? (
              <article>
                <button
                  type="button"
                  onClick={() => setReader(null)}
                  className="mb-5 inline-flex cursor-pointer items-center gap-2 text-xs font-bold uppercase tracking-wider text-velora-muted transition hover:text-velora-text lg:hidden"
                >
                  <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                  {t('Back')}
                </button>
                <h2 className="text-lg font-bold text-velora-text">{reader.data?.subject || t('(No subject)')}</h2>
                <p className="mt-1 text-xs text-zinc-500">{formatDate(reader.data?.created_at, language)}</p>
                <div className="mt-6 border-t border-white/[0.06] pt-6">
                  {reader.loading ? (
                    <LoadingSpinner inline label={t('Loading...')} />
                  ) : reader.error ? (
                    <p className="text-sm text-red-300" role="alert">
                      {t('Could not open this message.')}
                    </p>
                  ) : (
                    // Texto plano: nunca se interpreta HTML del mensaje.
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-zinc-300">{reader.data?.body}</p>
                  )}
                </div>
              </article>
            ) : (
              <p className="text-center text-sm text-zinc-500">
                <i className="fa-regular fa-envelope-open mb-3 block text-3xl text-zinc-600" aria-hidden="true" />
                {t('Select a message to read it.')}
              </p>
            )}
          </section>
        )}
      </div>
    </>
  )
}

export default AccountMessages
