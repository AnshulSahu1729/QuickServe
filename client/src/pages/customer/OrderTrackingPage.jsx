import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  MessageSquareText,
  Plus,
  Receipt,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import {
  IS_MOCK_API,
  getOrderById,
  updateOrderStatus,
} from '../../services/api.js'
import { ensureSocketConnected } from '../../services/socket.js'
import { useCart } from '../../context/CartContext.jsx'
import CustomerShell from './components/CustomerShell.jsx'
import LuxuryDialog from './components/LuxuryDialog.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import {
  ORDER_STEPS,
  formatOrderTime,
  formatPrice,
  isOrderComplete,
} from './utils.js'

const STATUS_ICONS = {
  RECEIVED: Clock,
  PREPARING: Flame,
  READY: CheckCircle2,
  SERVED: UtensilsCrossed,
}

function getShortStatusLabel(status) {
  const step = ORDER_STEPS.find((s) => s.key === status)
  return step ? step.shortLabel : status
}

export default function OrderTrackingPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { table, activeOrderIds, registerOrder } = useCart()

  const [sessionOrders, setSessionOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [previewUpdating, setPreviewUpdating] = useState(false)
  const [warningOpen, setWarningOpen] = useState(false)
  const warningTitleId = useId()

  // Keep unique list of IDs to track (current route order + all session orders)
  const idsToTrack = useMemo(
    () => Array.from(new Set([id, ...activeOrderIds].filter(Boolean))),
    [id, activeOrderIds],
  )

  const fetchAllOrders = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true)
      try {
        const results = await Promise.allSettled(
          idsToTrack.map((oid) => getOrderById(oid)),
        )
        const loaded = results
          .filter((r) => r.status === 'fulfilled')
          .map((r) => r.value)

        const current = loaded.find((o) => o._id === id)
        if (!current) {
          setError('Could not locate this order.')
          setSessionOrders([])
          return
        }

        // Keep orders from the same table that are unpaid (plus the current viewed order)
        const relevant = loaded.filter(
          (o) =>
            o._id === id ||
            (o.tableId === current.tableId && o.paymentStatus !== 'PAID'),
        )

        // Sort chronologically so Order 1 = earliest (e.g., Main Course), Order 2 = next (e.g., Dessert)
        relevant.sort(
          (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
        )

        setSessionOrders(relevant)
        setError('')

        if (current.paymentStatus !== 'PAID') {
          registerOrder(current._id)
        }
      } catch (err) {
        setError(err.message || 'Could not locate this order.')
      } finally {
        if (showSpinner) setLoading(false)
      }
    },
    [id, idsToTrack, registerOrder],
  )

  useEffect(() => {
    fetchAllOrders(true)
    // Fallback poll every 15s (Socket.IO pushes updates instantaneously)
    const interval = setInterval(() => fetchAllOrders(false), 15000)
    return () => clearInterval(interval)
  }, [fetchAllOrders])

  // Live Socket.IO: join table room & update order status instantaneously without refresh
  useEffect(() => {
    const tableId = sessionOrders[0]?.tableId || table?._id
    if (!tableId) return
    const s = ensureSocketConnected()
    const join = () => s.emit('join-table', tableId)
    const onStatusUpdated = (updated) => {
      if (!updated?._id) return
      setSessionOrders((prev) =>
        prev.some((o) => o._id === updated._id)
          ? prev.map((o) => (o._id === updated._id ? updated : o))
          : prev,
      )
    }
    join()
    s.on('connect', join)
    s.on('order-status-updated', onStatusUpdated)
    return () => {
      s.off('connect', join)
      s.off('order-status-updated', onStatusUpdated)
    }
  }, [sessionOrders[0]?.tableId, table?._id])

  const order = useMemo(
    () => sessionOrders.find((o) => o._id === id) || null,
    [sessionOrders, id],
  )

  const orderIndex = useMemo(() => {
    const idx = sessionOrders.findIndex((o) => o._id === id)
    return idx >= 0 ? idx + 1 : 1
  }, [sessionOrders, id])

  // Orders still being prepared/not yet ready or served
  const pendingOrders = useMemo(
    () =>
      sessionOrders
        .map((o, idx) => ({ ...o, tabNumber: idx + 1 }))
        .filter((o) => !isOrderComplete(o.orderStatus)),
    [sessionOrders],
  )

  const anyOrderComplete = useMemo(
    () => sessionOrders.some((o) => isOrderComplete(o.orderStatus)),
    [sessionOrders],
  )

  const handlePreviewStatus = async (status) => {
    if (!order || previewUpdating) return
    setPreviewUpdating(true)
    try {
      const updated = await updateOrderStatus(order._id, status)
      setSessionOrders((prev) =>
        prev.map((o) => (o._id === updated._id ? updated : o)),
      )
    } finally {
      setPreviewUpdating(false)
    }
  }

  const handleProceedToPayment = () => {
    if (pendingOrders.length > 0) {
      setWarningOpen(true)
    } else {
      navigate(`/bill/${order._id}`)
    }
  }

  const menuLink = table?.qrToken ? `/table/${table.qrToken}` : '/table/tbl_8f7a92'
  const activeStepIndex = useMemo(() => {
    if (order?.orderStatus === 'ACCEPTED') return 0
    if (order?.orderStatus === 'COMPLETED') return ORDER_STEPS.length - 1
    return Math.max(
      0,
      ORDER_STEPS.findIndex((s) => s.key === order?.orderStatus),
    )
  }, [order?.orderStatus])
  const baseStep = ORDER_STEPS[activeStepIndex] || ORDER_STEPS[0]
  const activeStep =
    order?.orderStatus === 'ACCEPTED'
      ? {
          ...baseStep,
          label: 'Order Accepted',
          shortLabel: 'Accepted',
          headline: 'Kitchen accepted your order',
          description: 'Our chefs have acknowledged your ticket and will begin preparing shortly.',
        }
      : baseStep
  const complete = order ? isOrderComplete(order.orderStatus) : false
  const ActiveIcon = order ? STATUS_ICONS[order.orderStatus] || ChefHat : ChefHat
  const hasMultipleOrders = sessionOrders.length > 1

  return (
    <CustomerShell>
      {/* Header */}
      <header className="luxury-hero-glow border-b border-line px-5 lg:px-10 pt-5 lg:pt-7 pb-5 lg:pb-6 lg:rounded-t-3xl">
        <div className="flex items-center justify-between gap-3 mb-2">
          <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold font-medium">
            {hasMultipleOrders
              ? `${sessionOrders.length} Active Orders · Live Status`
              : 'Live Order Status'}
          </p>
          <ThemeToggle />
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-ink">
            {order
              ? hasMultipleOrders
                ? `Order ${orderIndex} (${order.orderNumber})`
                : `Order ${order.orderNumber}`
              : 'Order Status'}
          </h1>

          {order?.tableNumber ? (
            <span className="rounded-full border border-line-strong bg-gold-soft px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-gold-accent">
              Table {order.tableNumber}
            </span>
          ) : null}
        </div>

        {/* Multi-Order Tabs (Order 1, Order 2, ...) */}
        {hasMultipleOrders ? (
          <nav
            aria-label="Your active orders"
            className="mt-4 -mx-1 px-1 overflow-x-auto no-scrollbar"
          >
            <div className="flex items-center gap-2 min-w-max">
              {sessionOrders.map((ord, idx) => {
                const isSelected = ord._id === id
                const ordComplete = isOrderComplete(ord.orderStatus)
                return (
                  <Link
                    key={ord._id}
                    to={`/order/${ord._id}`}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`min-h-[42px] rounded-full px-4 py-1.5 text-xs transition inline-flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-gold-btn border-gold-btn text-gold-btn-ink font-semibold shadow-sm'
                        : 'bg-surface border-line-strong text-ink hover:border-gold'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        ordComplete
                          ? isSelected
                            ? 'bg-emerald-200'
                            : 'bg-ready-ink'
                          : isSelected
                            ? 'bg-gold-btn-ink/75 animate-soft-pulse'
                            : 'bg-gold animate-soft-pulse'
                      }`}
                    />
                    <span className="whitespace-nowrap">Order {idx + 1}</span>
                    <span
                      className={`text-[0.68rem] whitespace-nowrap ${
                        isSelected ? 'opacity-85' : 'text-ink-muted'
                      }`}
                    >
                      · {getShortStatusLabel(ord.orderStatus)}
                    </span>
                  </Link>
                )
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="flex-1 px-4 lg:px-10 py-6 lg:py-8 flex flex-col gap-5">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
            <div className="h-11 w-11 rounded-full border border-line-strong border-t-gold animate-spin" />
            <p className="font-display mt-4 text-xl text-ink-secondary">
              Fetching kitchen status…
            </p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-4">
            <UtensilsCrossed className="h-10 w-10 text-gold/80" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink">Order Not Found</h2>
            <p className="text-sm text-ink-muted max-w-[30ch]">{error}</p>
            <Link
              to={menuLink}
              className="min-h-[44px] inline-flex items-center rounded-full bg-gold-btn px-6 py-2.5 text-sm font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition"
            >
              Return to Menu
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:items-start lg:gap-8">
            {/* Left Column: Status Hero + Actions + Timeline */}
            <div className="space-y-5">
              {/* Status Hero Card */}
              <section
                aria-live="polite"
                className={`rounded-3xl border p-6 text-center space-y-4 transition luxury-shadow ${
                  complete
                    ? 'luxury-ready-card'
                    : 'border-line-strong luxury-card-gradient'
                }`}
              >
                <div className="flex justify-center">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-full border ${
                      complete
                        ? 'border-ready-border bg-surface/60 text-ready-ink'
                        : 'border-line-strong bg-gold-soft text-gold animate-soft-pulse'
                    }`}
                  >
                    <ActiveIcon className="h-8 w-8" aria-hidden="true" />
                  </div>
                </div>

                <div>
                  <p
                    className={`text-[0.7rem] font-semibold uppercase tracking-[0.22em] ${
                      complete ? 'text-ready-ink' : 'text-gold'
                    }`}
                  >
                    {activeStep.label}
                  </p>
                  <h2
                    className="font-display mt-1.5 text-[1.95rem] font-semibold leading-tight text-ink"
                    style={{ textWrap: 'balance' }}
                  >
                    {activeStep.headline}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary max-w-[34ch] mx-auto">
                    {activeStep.description}
                  </p>
                </div>

                {!complete && order.estMinutes ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface-soft px-4 py-1.5 text-xs font-medium text-gold-accent">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Est. {order.estMinutes} mins
                  </div>
                ) : null}

                {complete ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-ready-border bg-surface/70 px-4 py-1.5 text-xs font-semibold text-ready-text">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {hasMultipleOrders ? `Order ${orderIndex} Complete` : 'Order Complete'}
                  </div>
                ) : null}
              </section>

              {/* Subtle cross-order reminder when another order is still being prepared */}
              {hasMultipleOrders && anyOrderComplete && pendingOrders.length > 0 ? (
                <div className="rounded-xl border border-line-strong bg-gold-soft px-4 py-3 flex items-start gap-2.5 text-xs text-ink-secondary">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-gold mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Still in the kitchen:{' '}
                    <span className="font-semibold text-ink">
                      {pendingOrders
                        .map((o) => `Order ${o.tabNumber} (${getShortStatusLabel(o.orderStatus)})`)
                        .join(', ')}
                    </span>
                    . You can wait until all courses are ready before paying.
                  </p>
                </div>
              ) : null}

              {/* Primary Actions — Always show Order Something Else; show Proceed to Payment when any order is complete */}
              <section className="space-y-2.5">
                {anyOrderComplete ? (
                  <button
                    type="button"
                    onClick={handleProceedToPayment}
                    className="w-full min-h-[52px] rounded-full bg-gold-btn px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.99] transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Proceed to Payment
                  </button>
                ) : null}

                <Link
                  to={menuLink}
                  className={`w-full min-h-[48px] rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition flex items-center justify-center gap-2 ${
                    anyOrderComplete
                      ? 'border border-line-strong bg-surface text-gold-accent hover:border-gold hover:bg-gold-soft'
                      : 'border border-line-strong bg-gold-soft text-gold-accent hover:bg-gold-btn hover:text-gold-btn-ink'
                  }`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Order Something Else
                </Link>
              </section>

              {/* 4-Step Visual Progress Tracker */}
              <section
                aria-label="Order progress"
                className="rounded-2xl border border-line bg-surface p-5 luxury-shadow"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                    Kitchen Timeline
                  </h3>
                  {order.createdAt ? (
                    <span className="text-xs text-ink-muted">
                      Placed {formatOrderTime(order.createdAt)}
                    </span>
                  ) : null}
                </div>

                <ol className="grid grid-cols-4 gap-2">
                  {ORDER_STEPS.map((step, idx) => {
                    const done = idx < activeStepIndex
                    const current = idx === activeStepIndex
                    return (
                      <li key={step.key} className="flex flex-col items-center text-center">
                        <div className="relative flex items-center justify-center w-full">
                          {idx > 0 ? (
                            <span
                              aria-hidden="true"
                              className={`absolute right-1/2 top-1/2 h-[2px] w-full -translate-y-1/2 ${
                                idx <= activeStepIndex ? 'bg-gold' : 'bg-line'
                              }`}
                            />
                          ) : null}
                          <span
                            className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold transition ${
                              current
                                ? complete
                                  ? 'border-ready-ink bg-ready-ink text-white shadow-md'
                                  : 'border-gold-btn bg-gold-btn text-gold-btn-ink shadow-md'
                                : done
                                  ? 'border-gold bg-gold-soft text-gold-accent'
                                  : 'border-line bg-surface-soft text-ink-muted'
                            }`}
                          >
                            {done || (current && complete) ? '✓' : idx + 1}
                          </span>
                        </div>
                        <span
                          className={`mt-2 text-[0.68rem] leading-tight ${
                            current
                              ? complete
                                ? 'font-semibold text-ready-ink'
                                : 'font-semibold text-gold-accent'
                              : done
                                ? 'text-ink-secondary'
                                : 'text-ink-muted'
                          }`}
                        >
                          {step.shortLabel}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </section>
            </div>

            {/* Right Column: Ordered Items Recap + Mock Preview */}
            <div className="space-y-5 lg:sticky lg:top-6">
              {/* Ordered Items Recap */}
              <section className="rounded-2xl border border-line bg-surface p-5 space-y-3 luxury-shadow">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-gold" aria-hidden="true" />
                    <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                      {hasMultipleOrders ? `Order ${orderIndex} Summary` : 'Order Summary'}
                    </h3>
                  </div>
                  <span className="text-xs text-ink-muted">{order.orderNumber}</span>
                </div>

                <ul className="divide-y divide-line">
                  {order.items.map((item) => (
                    <li
                      key={`${item.menuItemId}-${item.name}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="text-gold-accent font-semibold mr-2 tabular-nums">
                          {item.quantity}×
                        </span>
                        <span className="text-ink">{item.name}</span>
                      </div>
                      <span className="text-ink-secondary tabular-nums shrink-0 font-medium">
                        {formatPrice(item.subtotal ?? item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.specialInstructions ? (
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
                        {order.specialInstructions}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-line pt-3 flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-[0.16em] text-ink-secondary font-medium">
                    {hasMultipleOrders ? `Order ${orderIndex} Total` : 'Total Amount'}
                  </span>
                  <span className="font-display text-2xl font-semibold text-gold-accent tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </section>

              {/* Mock-Mode Preview Controls (remove automatically once backend & KDS are live) */}
              {IS_MOCK_API ? (
                <section
                  aria-label="Preview order status controls"
                  className="rounded-2xl border border-dashed border-line-strong bg-surface-soft p-4 space-y-2.5"
                >
                  <p className="text-[0.68rem] uppercase tracking-[0.18em] text-ink-muted text-center font-medium">
                    Demo Preview · {hasMultipleOrders ? `Order ${orderIndex} Status` : 'Simulate Kitchen Status'}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ORDER_STEPS.map((step) => {
                      const active = order.orderStatus === step.key
                      return (
                        <button
                          key={step.key}
                          type="button"
                          disabled={previewUpdating}
                          onClick={() => handlePreviewStatus(step.key)}
                          className={`min-h-[34px] rounded-full px-2 py-1 text-[0.68rem] font-medium transition cursor-pointer ${
                            active
                              ? 'bg-gold-btn text-gold-btn-ink font-semibold'
                              : 'border border-line bg-surface text-ink-secondary hover:border-line-strong'
                          }`}
                        >
                          {step.shortLabel}
                        </button>
                      )
                    })}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        )}
      </main>

      {/* Warning Modal if trying to pay before all orders are prepared & served */}
      <LuxuryDialog
        open={warningOpen}
        onClose={() => setWarningOpen(false)}
        titleId={warningTitleId}
        title="Orders Still Preparing"
        subtitle="Kitchen In Progress"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-line-strong bg-gold-soft p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-gold shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-ink-secondary">
              Some dishes from your table have not been prepared and served yet. You may wait
              until everything arrives, or proceed to settle the combined bill now.
            </p>
          </div>

          <ul className="divide-y divide-line rounded-xl border border-line bg-surface-soft px-4">
            {pendingOrders.map((pending) => (
              <li
                key={pending._id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <span className="font-medium text-ink">
                  Order {pending.tabNumber}{' '}
                  <span className="text-ink-muted text-xs">({pending.orderNumber})</span>
                </span>
                <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-[0.7rem] font-semibold text-gold-accent">
                  {getShortStatusLabel(pending.orderStatus)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              autoFocus
              onClick={() => setWarningOpen(false)}
              className="flex-1 min-h-[46px] rounded-full bg-gold-btn px-4 py-2.5 text-sm font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition cursor-pointer"
            >
              Wait for Meal
            </button>
            <button
              type="button"
              onClick={() => {
                setWarningOpen(false)
                navigate(`/bill/${order._id}`)
              }}
              className="flex-1 min-h-[46px] rounded-full border border-line-strong px-4 py-2.5 text-sm font-medium text-ink-secondary hover:border-gold hover:text-ink transition cursor-pointer"
            >
              Proceed Anyway
            </button>
          </div>
        </div>
      </LuxuryDialog>
    </CustomerShell>
  )
}
