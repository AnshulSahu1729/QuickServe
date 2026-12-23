import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// Native modal <dialog> wrapper following modern best practices:
// - Uses showModal() for top-layer focus trapping, inert background, and Esc support
// - Omits redundant role="dialog" / aria-modal
// - Uses closedby="any" with bounding-rect pointer fallback for Safari
export default function LuxuryDialog({
  open,
  onClose,
  title,
  subtitle,
  titleId,
  children,
  dismissible = true,
}) {
  const dialogRef = useRef(null)
  const pressedOutsideRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose?.()
    }

    const handleCancel = (e) => {
      if (!dismissible) {
        e.preventDefault()
      }
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('cancel', handleCancel)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('cancel', handleCancel)
    }
  }, [onClose, dismissible])

  // Progressive enhancement fallback where <dialog closedby="any"> is unsupported
  const isOutside = (e, el) => {
    const r = el.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }

  const handlePointerDown = (e) => {
    if (!dismissible || 'closedBy' in HTMLDialogElement.prototype) return
    const dialog = dialogRef.current
    if (dialog) pressedOutsideRef.current = isOutside(e, dialog)
  }

  const handlePointerUp = (e) => {
    if (!dismissible || 'closedBy' in HTMLDialogElement.prototype) return
    const dialog = dialogRef.current
    if (dialog && pressedOutsideRef.current && isOutside(e, dialog)) {
      dialog.close()
    }
    pressedOutsideRef.current = false
  }

  return (
    <dialog
      ref={dialogRef}
      closedby={dismissible ? 'any' : 'none'}
      aria-labelledby={titleId}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="m-auto w-[min(92vw,420px)] rounded-2xl border border-line-strong bg-surface p-0 text-ink open:animate-slide-up"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div className="min-w-0">
            <h1
              id={titleId}
              className="font-display text-2xl font-semibold tracking-wide text-ink leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-gold">
                {subtitle}
              </p>
            ) : null}
          </div>
          {dismissible ? (
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close dialog"
              className="min-h-[36px] min-w-[36px] shrink-0 rounded-full border border-line-strong text-ink-secondary hover:border-gold hover:text-ink flex items-center justify-center transition cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="pt-5">{children}</div>
      </div>
    </dialog>
  )
}
