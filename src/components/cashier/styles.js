// Clases compartidas por las pantallas de depósito y retirada (las mismas que ya
// usaban las páginas del cajero, centralizadas para no repetirlas en cada campo).
export const inputClass =
  'w-full rounded-xl border border-white/[0.09] bg-velora-black px-3.5 py-2.5 text-sm text-velora-text placeholder-zinc-500 transition-all focus:border-casino-scarlet focus:outline-none focus:ring-1 focus:ring-casino-scarlet disabled:opacity-60'

export const invalidInputClass = 'border-red-500/70 focus:border-red-500 focus:ring-red-500'

export const fieldLabelClass = 'mb-1 block text-xs font-semibold text-zinc-300'

export const sectionTitleClass = 'text-[11px] font-bold uppercase tracking-widest text-velora-muted'

export const hintClass = 'mt-1 block text-[11px] text-zinc-500'

export const errorClass = 'mt-1 block text-[11px] font-medium text-red-400'

export const cardClass = 'rounded-2xl border border-white/[0.08] bg-velora-card'
