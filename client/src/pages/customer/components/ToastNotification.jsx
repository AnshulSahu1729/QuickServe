import { BellRing, X } from 'lucide-react'

export default function ToastNotification({ message, onDismiss }) {
  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 pointer-events-none"
    >
      <div
        role="status"
        aria-live="polite"
        className={`max-w-[440px] w-full transition-all duration-300 ${
          message ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        {message ? (
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-line-strong bg-surface px-4 py-3 luxury-shadow backdrop-blur-md">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="flex-1 text-sm font-medium text-ink">{message}</p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="min-h-[30px] min-w-[30px] rounded-full text-ink-muted hover:text-ink flex items-center justify-center transition cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
