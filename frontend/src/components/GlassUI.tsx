import { AlertTriangle, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect, useId, useRef } from 'react'

interface GlassCardProps {
  children: ReactNode
  className?: string
  interactive?: boolean
}

export function GlassCard({ children, className = '', interactive = false }: GlassCardProps) {
  return (
    <article
      className={`glass glass-refract adaptive-card ui-card rounded-[1.5rem] ${interactive ? 'interactive-card' : ''} ${className}`}
    >
      {children}
    </article>
  )
}

interface StatusPillProps {
  label: string
  tone?: 'neutral' | 'mint' | 'violet' | 'orange' | 'sky' | 'amber'
}

const TONE_MAP = {
  neutral: 'bg-slate-900/6 text-slate-700 border-slate-900/10',
  mint: 'bg-[#16D9A0]/14 text-[#065F46] border-[#16D9A0]/35',
  violet: 'bg-[#7C3AED]/12 text-[#5B21B6] border-[#7C3AED]/30',
  orange: 'bg-[#FF7849]/14 text-[#9A3412] border-[#FF7849]/35',
  sky: 'bg-[#38BDF8]/16 text-[#0C4A6E] border-[#38BDF8]/40',
  amber: 'bg-amber-400/16 text-amber-900 border-amber-500/35',
}

export function StatusPill({ label, tone = 'neutral' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${TONE_MAP[tone]}`}
    >
      {label}
    </span>
  )
}

export function PlaceholderBadge({ label = 'Sample preview' }: { label?: string }) {
  return <StatusPill label={label} tone="amber" />
}

interface PageHeroProps {
  eyebrow: string
  title: string
  subtitle: string
  badge?: ReactNode
  compact?: boolean
  children?: ReactNode
}

export function PageHero({ eyebrow, title, subtitle, badge, compact = false, children }: PageHeroProps) {
  const reduceMotion = useReducedMotion()
  return (
    <section
      className={`page-hero mx-auto max-w-6xl px-4 sm:px-6 ${compact ? 'page-hero-compact' : ''}`}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0.9, transform: 'translateY(10px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-3xl"
      >
        <div className="page-hero-labels mb-2.5 flex flex-wrap items-center gap-2 sm:mb-3.5">
          <span className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#10121C] uppercase sm:px-3.5 sm:py-1 sm:text-[11px]">
            <span className="bg-gradient-brand h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2" aria-hidden="true" />
            {eyebrow}
          </span>
        </div>
        <h1
          className={`font-display font-extrabold text-[#10121C] ${
            compact ? 'text-[1.75rem] sm:text-4xl lg:text-[2.75rem]' : 'text-[2rem] sm:text-5xl lg:text-[3.75rem]'
          }`}
        >
          {title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-[#475569] sm:mt-3.5 sm:text-base">
          {subtitle}
        </p>
        {badge && <div className="page-hero-status mt-3">{badge}</div>}
        {children && <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3">{children}</div>}
      </motion.div>
    </section>
  )
}

interface SectionHeadingProps {
  eyebrow?: string
  title: ReactNode
  description?: string
  action?: ReactNode
  dark?: boolean
}

export function SectionHeading({ eyebrow, title, description, action, dark = false }: SectionHeadingProps) {
  return (
    <div className="section-heading mb-6 flex flex-col gap-2.5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
      <div>
        {eyebrow && (
          <p
            className={`mb-1 text-[10px] font-bold tracking-[0.12em] uppercase sm:mb-2 sm:text-[11px] ${
              dark ? 'text-[#16D9A0]' : 'text-[#5B21B6]'
            }`}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={`heading-tight text-[1.4rem] font-extrabold sm:text-3xl lg:text-4xl ${
            dark ? 'text-white' : 'text-[#10121C]'
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className={`mt-1 max-w-2xl text-[13px] leading-relaxed sm:mt-2 sm:text-[15px] ${dark ? 'text-slate-300' : 'text-[#475569]'}`}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

interface RevealBlockProps {
  children: ReactNode
  delay?: number
  className?: string
}

export function RevealBlock({ children, delay = 0, className = '' }: RevealBlockProps) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0.65, transform: 'translateY(18px)' }}
      whileInView={{ opacity: 1, transform: 'translateY(0)' }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.3, delay: Math.min(delay, 0.12), ease: [0.23, 1, 0.32, 1] }}
      className={`reveal-block ${className}`}
    >
      {children}
    </motion.div>
  )
}

interface GlassModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export function GlassModal({ open, title, onClose, children }: GlassModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    let pressedOutside = false
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onDown = (e: PointerEvent) => { pressedOutside = isOutside(e) }
    const onUp = (e: PointerEvent) => { if (pressedOutside && isOutside(e)) dialog.close() }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = ''
        onClose()
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="glass-strong flex max-h-[86dvh] flex-col overflow-hidden rounded-[1.75rem] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 pb-4">
          <h2 id={titleId} className="heading-tight text-xl font-bold text-[#10121C] sm:text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white text-[#10121C]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5 overflow-y-auto overscroll-contain pr-1">{children}</div>
      </div>
    </dialog>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <GlassModal open={open} title={title} onClose={onCancel}>
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p>{description}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="glass-pill pressable rounded-full px-5 py-2.5 text-sm font-semibold text-[#10121C]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="pressable rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </GlassModal>
  )
}
