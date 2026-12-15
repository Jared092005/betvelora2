const variants = {
  error: {
    box: 'border-red-500/30 bg-red-950/30 text-red-200',
    icon: 'fa-solid fa-circle-exclamation text-red-400',
  },
  success: {
    box: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200',
    icon: 'fa-solid fa-circle-check text-emerald-400',
  },
  info: {
    box: 'border-white/10 bg-white/[0.04] text-zinc-300',
    icon: 'fa-solid fa-circle-info text-velora-muted',
  },
}

/** Aviso de formulario (error, éxito o información). No pinta nada sin texto. */
function FormAlert({ type = 'error', children }) {
  if (!children) return null

  const variant = variants[type] ?? variants.error

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${variant.box}`}
    >
      <i className={`${variant.icon} mt-0.5`} aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}

export default FormAlert
