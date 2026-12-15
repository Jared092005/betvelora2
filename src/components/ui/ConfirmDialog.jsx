import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Diálogo de confirmación modal.
 * - Escape, clic fuera o "Cancelar" llaman a `onCancel`.
 * - El foco empieza en "Cancelar" (la opción segura), queda atrapado dentro del
 *   diálogo y vuelve al elemento que lo abrió al cerrarse.
 * - Opcionales: `children` (contenido extra bajo la descripción), `extraAction`
 *   ({ label, onClick }: una tercera opción) y `busy` (desactiva las acciones
 *   mientras se procesa).
 */
function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  children,
  extraAction,
  busy = false,
}) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const onCancelRef = useRef(onCancel)

  useEffect(() => {
    onCancelRef.current = onCancel
  }, [onCancel])

  useEffect(() => {
    if (!open) return undefined

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cancelRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancelRef.current?.()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return

      const focusable = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onCancel}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-200 starting:opacity-0"
      />

      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        aria-busy={busy || undefined}
        className={`relative w-full ${children ? 'max-w-md' : 'max-w-sm'} rounded-2xl border border-white/10 bg-velora-card p-6 text-center shadow-2xl transition duration-200 starting:scale-95 starting:opacity-0 sm:p-8`}
      >
        <h2 id={titleId} className="mt-5 text-lg font-black uppercase tracking-wide text-velora-text">
          {title}
        </h2>

        {description && (
          <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-velora-muted">
            {description}
          </p>
        )}

        {children && <div className="mt-4 space-y-3 text-left text-sm leading-relaxed text-zinc-300">{children}</div>}

        <div className={`mt-7 flex flex-col-reverse gap-3 ${extraAction ? '' : 'sm:flex-row'}`}>
          <button ref={cancelRef} type="button" onClick={onCancel} className="account-btn-secondary flex-1">
            {cancelLabel}
          </button>
          {extraAction && (
            <button
              type="button"
              onClick={extraAction.onClick}
              disabled={busy}
              className="account-btn-secondary flex-1 disabled:cursor-wait disabled:opacity-60"
            >
              {extraAction.label}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="account-btn-primary flex-1 disabled:cursor-wait disabled:opacity-60"
          >
            {busy && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default ConfirmDialog
