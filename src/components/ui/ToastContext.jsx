import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const DEFAULT_DURATION = 4000
const EXIT_MS = 200

const variants = {
  success: { icon: 'fa-solid fa-circle-check', iconClass: 'text-emerald-400', accent: 'bg-emerald-500' },
  error: { icon: 'fa-solid fa-circle-exclamation', iconClass: 'text-red-400', accent: 'bg-velora-red' },
  info: { icon: 'fa-solid fa-circle-info', iconClass: 'text-zinc-300', accent: 'bg-zinc-400' },
}

const ToastContext = createContext(null)

function ToastItem({ toast, onDismiss }) {
  const [leaving, setLeaving] = useState(false)
  const variant = variants[toast.type] ?? variants.info

  const close = useCallback(() => {
    setLeaving(true)
    window.setTimeout(() => onDismiss(toast.id), EXIT_MS)
  }, [onDismiss, toast.id])

  useEffect(() => {
    const timer = window.setTimeout(close, toast.duration)
    return () => window.clearTimeout(timer)
  }, [close, toast.duration])

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-white/10 bg-velora-card/95 py-3.5 pl-5 pr-3 shadow-2xl backdrop-blur-md transition duration-200 starting:translate-y-[-8px] starting:opacity-0 ${
        leaving ? 'translate-y-[-8px] opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${variant.accent}`} aria-hidden="true" />
      <i className={`${variant.icon} ${variant.iconClass} mt-0.5 text-base`} aria-hidden="true" />

      <div className="min-w-0 flex-1">
        {toast.title && <p className="text-sm font-bold text-velora-text">{toast.title}</p>}
        {toast.message && <p className="mt-0.5 text-xs leading-relaxed text-velora-muted">{toast.message}</p>}
      </div>

      <button
        type="button"
        onClick={close}
        aria-label={toast.closeLabel}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/5 hover:text-velora-text"
      >
        <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
      </button>
    </div>
  )
}

/** Notificaciones emergentes que se cierran solas (arriba a la derecha; arriba en móvil). */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback((type, { title, message, duration = DEFAULT_DURATION, closeLabel = 'Close' } = {}) => {
    nextId.current += 1
    const toast = { id: nextId.current, type, title, message, duration, closeLabel }
    // Como mucho tres a la vez: la más antigua deja sitio a la nueva.
    setToasts((current) => [...current.slice(-2), toast])
    return toast.id
  }, [])

  const value = useMemo(
    () => ({
      success: (options) => show('success', options),
      error: (options) => show('error', options),
      info: (options) => show('info', options),
      dismiss,
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:w-96 sm:items-end sm:px-0"
        >
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }

  return context
}
