import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  MessageSquareText,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { createOrder } from '../../services/api.js'
import { useCart } from '../../context/CartContext.jsx'
import CustomerShell from './components/CustomerShell.jsx'
import ConfirmOrderDialog from './components/ConfirmOrderDialog.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { formatPrice } from './utils.js'

const MAX_INSTRUCTIONS_LENGTH = 250
const INSTRUCTION_SUGGESTIONS = [
  'Less spicy',
  'No onions',
  'Extra chutney',
  'Serve drinks first',
  'Less oil',
]

export default function CartPage() {
  const navigate = useNavigate()
  const {
    table,
    cart,
    specialInstructions,
    setSpecialInstructions,
    totalItems,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
    registerOrder,
  } = useCart()

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const menuLink = table?.qrToken ? `/table/${table.qrToken}` : '/table/tbl_8f7a92'

  const handleAddSuggestion = (note) => {
    const current = (specialInstructions || '').trim()
    if (current.toLowerCase().includes(note.toLowerCase())) return
    const next = current ? `${current}; ${note}` : note
    setSpecialInstructions(next.slice(0, MAX_INSTRUCTIONS_LENGTH))
  }

  const handleConfirmOrder = async () => {
    setSubmitting(true)
    setError('')
    try {
      const created = await createOrder({
        tableId: table?._id || 't5',
        items: cart.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          quantity: item.quantity,
        })),
        paymentMethod: 'CASH',
        specialInstructions: specialInstructions.trim(),
      })
      registerOrder(created._id)
      clearCart()
      setConfirmOpen(false)
      navigate(`/order/${created._id}`, { replace: true })
    } catch (err) {
      setError(err.message || 'Could not place your order. Please try again.')
      setConfirmOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CustomerShell>
      {/* Header */}
      <header className="luxury-hero-glow border-b border-line px-5 lg:px-10 pt-5 lg:pt-7 pb-5 lg:pb-6 lg:rounded-t-3xl">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={menuLink}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-gold transition luxury-shadow"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Menu
          </Link>

          <div className="flex items-center gap-2">
            {table ? (
              <span className="rounded-full border border-line-strong bg-gold-soft px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-gold-accent">
                Table {table.tableNumber}
              </span>
            ) : null}
            <ThemeToggle />
          </div>
        </div>

        <h1 className="font-display mt-4 text-3xl font-semibold tracking-wide text-ink">
          Your Selection
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Review your dishes and quantities before sending to the kitchen.
        </p>
      </header>

      {/* Main */}
      <main className="flex-1 px-4 lg:px-10 py-6 lg:py-8 flex flex-col">
        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border luxury-error-banner px-4 py-3 text-sm"
          >
            {error}
          </div>
        ) : null}

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-16 space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-line-strong bg-surface text-gold luxury-shadow">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Your Table Order is Empty
            </h2>
            <p className="text-sm text-ink-muted max-w-[30ch]">
              Browse our curated menu and select the dishes you would like to enjoy.
            </p>
            <Link
              to={menuLink}
              className="mt-2 inline-flex min-h-[46px] items-center justify-center rounded-full bg-gold-btn px-7 py-2.5 text-sm font-semibold tracking-wide text-gold-btn-ink hover:bg-gold-btn-hover transition"
            >
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start justify-between gap-6 lg:gap-8">
            <div className="space-y-3">
              {cart.map((item) => (
                <article
                  key={item.menuItemId}
                  className="rounded-2xl border border-line bg-surface p-4 luxury-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.66rem] uppercase tracking-[0.18em] text-gold font-medium">
                        {item.category || 'Selected Dish'}
                      </p>
                      <h2 className="font-display mt-0.5 text-xl font-semibold text-ink leading-snug">
                        {item.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                        {formatPrice(item.price)} each
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.menuItemId)}
                      aria-label={`Remove ${item.name}`}
                      className="min-h-[34px] min-w-[34px] shrink-0 rounded-full border border-line text-ink-muted hover:border-nonveg hover:text-nonveg flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-full border border-line-strong bg-surface-soft">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="min-h-[36px] min-w-[36px] rounded-l-full text-gold-accent hover:bg-gold-soft flex items-center justify-center transition cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span
                        className="min-w-[28px] text-center text-sm font-semibold text-ink tabular-nums"
                        aria-live="polite"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="min-h-[36px] min-w-[36px] rounded-r-full text-gold-accent hover:bg-gold-soft flex items-center justify-center transition cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-base font-semibold text-gold-accent tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                </article>
              ))}

              {/* Special Instructions for the Kitchen */}
              <section
                aria-labelledby="special-instructions-label"
                className="rounded-2xl border border-line bg-surface p-3.5 sm:p-4 luxury-shadow space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    id="special-instructions-label"
                    htmlFor="special-instructions"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold"
                  >
                    <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Special Instructions
                  </label>
                  <span className="text-[0.68rem] text-ink-muted tabular-nums">
                    {specialInstructions.length}/{MAX_INSTRUCTIONS_LENGTH}
                  </span>
                </div>

                <textarea
                  id="special-instructions"
                  rows={2}
                  maxLength={MAX_INSTRUCTIONS_LENGTH}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Optional note for the chef (e.g., less spicy, no onions, allergy alert)…"
                  className="w-full resize-none rounded-xl border border-line-strong bg-surface-soft px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  {INSTRUCTION_SUGGESTIONS.map((chip) => {
                    const added = specialInstructions
                      .toLowerCase()
                      .includes(chip.toLowerCase())
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleAddSuggestion(chip)}
                        disabled={added}
                        className={`min-h-[30px] rounded-full border px-3 py-1 text-[0.7rem] font-medium transition cursor-pointer ${
                          added
                            ? 'border-gold bg-gold-soft text-gold-accent opacity-75 cursor-default'
                            : 'border-line bg-surface-soft text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        + {chip}
                      </button>
                    )
                  })}
                </div>
              </section>

              {/* Add Something Else button */}
              <Link
                to={menuLink}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-dashed border-line-strong bg-gold-soft px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-gold-accent hover:border-gold transition"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Something Else
              </Link>
            </div>

            {/* Total & Checkout Panel */}
            <section
              aria-label="Order summary"
              className="lg:sticky lg:top-6 rounded-2xl border border-line-strong luxury-card-gradient p-5 lg:p-6 space-y-4 luxury-shadow"
            >
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-ink-secondary">
                  <span>Items ({totalItems})</span>
                  <span className="tabular-nums font-medium">{formatPrice(subtotal)}</span>
                </div>
              </div>

              <div className="border-t border-line pt-3 flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-[0.18em] text-ink-secondary font-medium">
                  Total Amount
                </span>
                <span className="font-display text-3xl font-semibold text-gold-accent tabular-nums">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="w-full min-h-[50px] rounded-full bg-gold-btn px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.99] transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Confirm & Checkout
              </button>
            </section>
          </div>
        )}
      </main>

      <ConfirmOrderDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmOrder}
        items={cart}
        totalAmount={subtotal}
        tableNumber={table?.tableNumber}
        specialInstructions={specialInstructions.trim()}
        submitting={submitting}
      />
    </CustomerShell>
  )
}
