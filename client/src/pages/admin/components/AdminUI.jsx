import { useEffect } from 'react'
import { CheckCircle2, X } from 'lucide-react'

const TONE_CLASSES = {
  gold: 'bg-gold-soft text-gold-accent border-line-strong',
  green: 'border-ready-border text-ready-ink bg-[var(--qs-ready-bg)]',
  amber: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  red: 'luxury-error-banner',
  neutral: 'bg-surface-soft text-ink-secondary border-line',
}

export function StatusBadge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold border whitespace-nowrap ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  )
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-surface rounded-2xl border border-line luxury-shadow ${className}`}
    >
      {children}
    </div>
  )
}

export function KpiCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 luxury-shadow transition ${
        accent
          ? 'bg-surface-alt border-line-strong'
          : 'bg-surface border-line'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.68rem] sm:text-xs font-medium text-ink-muted uppercase tracking-[0.08em]">
            {label}
          </p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1 leading-none">
            {value}
          </p>
          {hint && (
            <p className="text-xs text-ink-secondary mt-2 truncate">{hint}</p>
          )}
        </div>
        {Icon && (
          <div className="h-10 w-10 rounded-xl bg-gold-soft border border-line flex items-center justify-center text-gold shrink-0">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  )
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-gold-btn hover:bg-gold-btn-hover text-gold-btn-ink border-transparent',
    secondary: 'bg-surface hover:bg-surface-soft text-ink border-line-strong',
    ghost: 'bg-transparent hover:bg-surface-soft text-ink-secondary hover:text-ink border-transparent',
    danger: 'luxury-error-banner hover:opacity-90 border',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-5 py-2.5 text-sm rounded-xl',
  }
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function ToggleSwitch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer disabled:opacity-50 ${
        checked
          ? 'bg-gold-btn border-gold-btn'
          : 'bg-surface-alt border-line-strong'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-surface shadow transition ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90dvh] flex flex-col bg-surface rounded-2xl border border-line-strong shadow-2xl overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-ink leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-soft cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete' }) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-ink-secondary">{message}</p>
      <div className="flex justify-end gap-2 mt-6">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}

export function Toast({ message, onClose }) {
  if (!message) return null
  return (
    <div className="fixed bottom-5 right-5 z-50 animate-slide-up">
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-surface border border-line-strong luxury-shadow text-sm font-medium text-ink">
        <CheckCircle2 className="h-4 w-4 text-gold shrink-0" />
        <span>{message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="ml-1 text-ink-muted hover:text-ink cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-ink-secondary uppercase tracking-[0.06em]">
        {label}
      </span>
      {children}
      {hint && <span className="block text-[0.72rem] text-ink-muted">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-gold-soft transition'

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-surface-soft border border-line flex items-center justify-center text-gold mb-3">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      {description && <p className="text-sm text-ink-muted mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
