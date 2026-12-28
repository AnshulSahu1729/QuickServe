import { useId } from 'react'
import { Loader2, MessageSquareText, Sparkles } from 'lucide-react'
import LuxuryDialog from './LuxuryDialog.jsx'
import { formatPrice } from '../utils.js'

export default function ConfirmOrderDialog({
  open,
  onClose,
  onConfirm,
  items,
  totalAmount,
  tableNumber,
  specialInstructions = '',
  submitting,
}) {
  const titleId = useId()
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <LuxuryDialog
      open={open}
      onClose={onClose}
      dismissible={!submitting}
      titleId={titleId}
      title="Confirm Your Order"
      subtitle={
        tableNumber
          ? `Table ${tableNumber} · ${totalCount} ${totalCount === 1 ? 'Dish' : 'Dishes'}`
          : `${totalCount} Selected`
      }
    >
      <div className="space-y-5">
        <ul className="max-h-52 overflow-y-auto divide-y divide-line pr-1">
          {items.map((item) => (
            <li key={item.menuItemId} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{item.name}</p>
                <p className="text-xs text-ink-muted">
                  {item.quantity} × {formatPrice(item.price)}
                </p>
              </div>
              <p className="text-sm font-semibold text-gold-accent tabular-nums shrink-0">
                {formatPrice(item.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        {specialInstructions ? (
          <div className="rounded-xl border border-line bg-surface-soft px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
            <MessageSquareText
              className="h-4 w-4 text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[0.62rem] uppercase tracking-[0.16em] text-gold font-semibold">
                Special Instructions
              </p>
              <p className="text-ink-secondary mt-0.5 leading-snug break-words">
                {specialInstructions}
              </p>
            </div>
          </div>
        ) : null}

        <div className="rounded-xl border border-line-strong bg-surface-soft px-4 py-3 flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.16em] text-ink-secondary">
            Order Total
          </span>
          <span className="font-display text-2xl font-semibold text-gold-accent tabular-nums">
            {formatPrice(totalAmount)}
          </span>
        </div>

        <p className="text-xs text-ink-muted leading-relaxed">
          Your order will be sent straight to the kitchen. You may add more dishes anytime
          before settling your bill.
        </p>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5">
          <button
            type="button"
            autoFocus
            disabled={submitting}
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-full border border-line-strong px-4 py-2.5 text-sm font-medium text-ink-secondary hover:border-gold hover:text-ink transition disabled:opacity-50 cursor-pointer"
          >
            Go Back
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="flex-[1.35] min-h-[46px] rounded-full bg-gold-btn px-4 py-2.5 text-sm font-semibold tracking-wide text-gold-btn-ink hover:bg-gold-btn-hover transition disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending to Kitchen...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Place Order
              </>
            )}
          </button>
        </div>
      </div>
    </LuxuryDialog>
  )
}
