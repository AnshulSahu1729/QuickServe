import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Plus,
  Receipt,
  Sparkles,
  Star,
} from 'lucide-react'
import {
  getOrderById,
  sendServiceRequest,
  updateOrderPayment,
} from '../../services/api.js'
import { useCart } from '../../context/CartContext.jsx'
import CustomerShell from './components/CustomerShell.jsx'
import ToastNotification from './components/ToastNotification.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { GOOGLE_REVIEW_URL, formatPrice } from './utils.js'

export default function BillPage() {
  const { id } = useParams()
  const { table, activeOrderIds, clearSessionOrders } = useCart()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMethod, setSelectedMethod] = useState('ONLINE') // 'ONLINE' | 'CASH'
  const [processing, setProcessing] = useState(false)
  const [paymentDone, setPaymentDone] = useState(null) // { method, message }
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)
  const settledRef = useRef(false)

  const showToast = (msg) => {
    clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(''), 3600)
  }

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current)
  }, [])

  useEffect(() => {
    // Keep the current receipt & confirmation visible after clearing the session
    if (settledRef.current) return

    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        // Load primary order plus any additional unpaid orders placed in this table session
        const idsToLoad = Array.from(new Set([id, ...activeOrderIds])).filter(Boolean)
        const results = await Promise.allSettled(idsToLoad.map((oid) => getOrderById(oid)))
        const primary = results[0].status === 'fulfilled' ? results[0].value : null

        if (!primary) {
          throw new Error('We could not find your bill for this order.')
        }

        const tableOrders = results
          .filter((r) => r.status === 'fulfilled')
          .map((r) => r.value)
          .filter((o) => o.tableId === primary.tableId && o.paymentStatus !== 'PAID')

        const finalOrders = tableOrders.length > 0 ? tableOrders : [primary]
        if (!active) return
        setOrders(finalOrders)
        if (primary.paymentStatus === 'PAID') {
          settledRef.current = true
          clearSessionOrders()
          setPaymentDone({
            method: primary.paymentMethod,
            message: 'Payment recorded. Your session has been cleared for the next order.',
          })
        }
      } catch (err) {
        if (!active) return
        setError(err.message || 'Unable to load your bill.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id, activeOrderIds, clearSessionOrders])

  const combinedItems = useMemo(() => {
    const map = new Map()
    for (const order of orders) {
      for (const item of order.items || []) {
        const key = `${item.menuItemId}-${item.price}`
        const existing = map.get(key)
        const lineTotal = item.subtotal ?? item.price * item.quantity
        if (existing) {
          existing.quantity += item.quantity
          existing.subtotal += lineTotal
        } else {
          map.set(key, {
            key,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            subtotal: lineTotal,
          })
        }
      }
    }
    return Array.from(map.values())
  }, [orders])

  const grandTotal = useMemo(
    () => orders.reduce((sum, ord) => sum + Number(ord.totalAmount || 0), 0),
    [orders],
  )

  const tableNumber = orders[0]?.tableNumber || table?.tableNumber
  const tableId = orders[0]?.tableId || table?._id
  const menuLink = table?.qrToken ? `/table/${table.qrToken}` : '/table/tbl_8f7a92'
  const unservedOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'RECEIVED' || o.orderStatus === 'PREPARING'),
    [orders],
  )

  const handleConfirmPayment = async () => {
    if (processing || orders.length === 0) return
    setProcessing(true)
    try {
      if (selectedMethod === 'CASH') {
        await Promise.all(
          orders.map((ord) =>
            updateOrderPayment(ord._id, { paymentMethod: 'CASH', paymentStatus: 'PENDING' }),
          ),
        )
        await sendServiceRequest({
          tableId,
          tableNumber,
          type: 'REQUEST_BILL',
        })
        // Erase previous order/cart session data once payment is finalized
        settledRef.current = true
        clearSessionOrders()
        setPaymentDone({
          method: 'CASH',
          message: `Our staff has been notified to collect ${formatPrice(grandTotal)} in cash at Table ${tableNumber || ''}. Your previous order session has been cleared for the next order.`,
        })
        showToast('Staff notified — cash bill requested!')
      } else {
        // Phase 3 / V2: Launch Razorpay checkout + server-side webhook verification
        await Promise.all(
          orders.map((ord) =>
            updateOrderPayment(ord._id, { paymentMethod: 'ONLINE', paymentStatus: 'PAID' }),
          ),
        )
        // Erase previous order/cart session data once payment is complete
        settledRef.current = true
        clearSessionOrders()
        setPaymentDone({
          method: 'ONLINE',
          message: 'Payment complete (demo preview — live Razorpay connects in Version 2). Your previous order session has been cleared.',
        })
        showToast('Payment complete — session cleared!')
      }
    } catch {
      showToast('Something went wrong. Please try again or call a waiter.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <CustomerShell>
      <ToastNotification message={toast} onDismiss={() => setToast('')} />

      {/* Header */}
      <header className="luxury-hero-glow border-b border-line px-5 lg:px-10 pt-5 lg:pt-7 pb-5 lg:pb-6 lg:rounded-t-3xl">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={`/order/${id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-gold transition luxury-shadow"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Order Status
          </Link>

          <div className="flex items-center gap-2">
            {tableNumber ? (
              <span className="rounded-full border border-line-strong bg-gold-soft px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-gold-accent">
                Table {tableNumber}
              </span>
            ) : null}
            <ThemeToggle />
          </div>
        </div>

        <h1 className="font-display mt-4 text-3xl font-semibold tracking-wide text-ink">
          Your Final Bill
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          {orders.length > 1
            ? `Combined itemized receipt for ${orders.length} table orders.`
            : `Itemized receipt for order ${orders[0]?.orderNumber || ''}.`}
        </p>
      </header>

      <main className="flex-1 px-4 lg:px-10 py-6 lg:py-8 flex flex-col gap-5">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
            <div className="h-11 w-11 rounded-full border border-line-strong border-t-gold animate-spin" />
            <p className="font-display mt-4 text-xl text-ink-secondary">Preparing your receipt…</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-4">
            <Receipt className="h-10 w-10 text-gold/80" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink">Bill Unavailable</h2>
            <p className="text-sm text-ink-muted max-w-[30ch]">{error}</p>
            <Link
              to={menuLink}
              className="min-h-[44px] inline-flex items-center rounded-full bg-gold-btn px-6 py-2.5 text-sm font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition"
            >
              Return to Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {unservedOrders.length > 0 && !paymentDone ? (
              <div
                role="status"
                className="rounded-xl border border-line-strong bg-gold-soft px-4 py-3 flex items-start gap-2.5 text-xs text-ink-secondary"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-gold mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Heads up:{' '}
                  <span className="font-semibold text-ink">
                    {unservedOrders.map((o) => o.orderNumber).join(', ')}
                  </span>{' '}
                  {unservedOrders.length === 1 ? 'is' : 'are'} still being prepared in the kitchen
                  and included in this receipt.
                </p>
              </div>
            ) : null}

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
            {/* Left Column: Editorial Receipt Card */}
            <section
              aria-label="Itemized receipt"
              className="rounded-3xl border border-line-strong luxury-card-gradient p-5 space-y-4 luxury-shadow"
            >
              <div className="text-center border-b border-dashed border-line-strong pb-4">
                <p className="text-[0.65rem] uppercase tracking-[0.26em] text-gold font-semibold">
                  QuickServe Fine Dining
                </p>
                <p className="font-display mt-0.5 text-xl font-semibold text-ink">
                  Table {tableNumber} Receipt
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {orders.map((o) => o.orderNumber).join(' · ')}
                </p>
              </div>

              <ul className="divide-y divide-line">
                {combinedItems.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-start justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-ink font-medium">{item.name}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <p className="text-gold-accent font-semibold tabular-nums shrink-0">
                      {formatPrice(item.subtotal)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="border-t border-dashed border-line-strong pt-4 flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-ink-secondary font-medium">
                  Total Payable
                </span>
                <span className="font-display text-3xl font-semibold text-gold-accent tabular-nums">
                  {formatPrice(grandTotal)}
                </span>
              </div>
            </section>

            {/* Right Column: Payment Options + Neutral Review */}
            <div className="space-y-5 lg:sticky lg:top-6">
            {/* Payment Options OR Confirmation */}
            {paymentDone ? (
              <section className="rounded-2xl border luxury-ready-card p-6 text-center space-y-3 animate-slide-up luxury-shadow">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ready-border bg-surface/70 text-ready-ink">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </div>
                <p className="text-[0.68rem] uppercase tracking-[0.22em] text-ready-ink font-semibold">
                  {paymentDone.method === 'CASH'
                    ? 'Cash Settlement Requested'
                    : 'Payment Preview Complete'}
                </p>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Thank You for Dining With Us
                </h2>
                <p className="text-xs leading-relaxed text-ink-secondary max-w-[34ch] mx-auto">
                  {paymentDone.message}
                </p>
                <Link
                  to={menuLink}
                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface px-6 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-accent hover:bg-gold-soft transition"
                >
                  Back to Menu
                </Link>
              </section>
            ) : (
              <section aria-label="Payment method" className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  Choose Payment Option
                </h2>

                <div className="grid gap-3" role="radiogroup" aria-label="Payment options">
                  {/* Pay Online (Razorpay — V2) */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMethod === 'ONLINE'}
                    onClick={() => setSelectedMethod('ONLINE')}
                    className={`w-full rounded-2xl border p-4 text-left transition flex items-start gap-3.5 luxury-shadow cursor-pointer ${
                      selectedMethod === 'ONLINE'
                        ? 'border-gold bg-surface-alt'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        selectedMethod === 'ONLINE'
                          ? 'border-gold bg-gold-soft text-gold-accent'
                          : 'border-line text-ink-muted'
                      }`}
                    >
                      <CreditCard className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xl font-semibold text-ink leading-tight">
                          Pay Online
                        </span>
                        <span className="rounded-full border border-line-strong bg-gold-soft px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-gold-accent">
                          Razorpay · V2
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        UPI, Credit / Debit Cards & Net Banking. Live gateway coming in Version 2.
                      </p>
                    </div>
                  </button>

                  {/* Pay by Cash */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMethod === 'CASH'}
                    onClick={() => setSelectedMethod('CASH')}
                    className={`w-full rounded-2xl border p-4 text-left transition flex items-start gap-3.5 luxury-shadow cursor-pointer ${
                      selectedMethod === 'CASH'
                        ? 'border-gold bg-surface-alt'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        selectedMethod === 'CASH'
                          ? 'border-gold bg-gold-soft text-gold-accent'
                          : 'border-line text-ink-muted'
                      }`}
                    >
                      <Banknote className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-display text-xl font-semibold text-ink leading-tight block">
                        Pay by Cash
                      </span>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Request our staff at Table {tableNumber || ''} or pay directly at the counter.
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={processing}
                  onClick={handleConfirmPayment}
                  className="mt-2 w-full min-h-[52px] rounded-full bg-gold-btn px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.99] transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {processing
                    ? 'Processing…'
                    : selectedMethod === 'ONLINE'
                      ? `Preview Online Pay · ${formatPrice(grandTotal)}`
                      : `Request Cash Payment · ${formatPrice(grandTotal)}`}
                </button>

                <Link
                  to={menuLink}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary hover:border-line-strong hover:text-ink transition"
                >
                  <Plus className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  Order Something Else
                </Link>
              </section>
            )}

            {/* Neutral Google Review Invitation (Playbook page 8: open to all guests, never gated) */}
            <section className="rounded-2xl border border-line bg-surface p-5 text-center space-y-2.5 luxury-shadow">
              <div className="flex justify-center gap-1 text-gold" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-gold/25 stroke-gold" />
                ))}
              </div>
              <h3 className="font-display text-xl font-semibold text-ink">
                Share Your Experience
              </h3>
              <p className="text-xs leading-relaxed text-ink-muted max-w-[34ch] mx-auto">
                We welcome every guest&apos;s honest feedback — your thoughts help us serve you even
                better.
              </p>
              <a
                href={GOOGLE_REVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-line-strong px-5 py-2 text-xs font-semibold text-gold-accent hover:bg-gold-soft transition"
              >
                Leave a Google Review
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </section>
            </div>
          </div>
          </div>
        )}
      </main>
    </CustomerShell>
  )
}
