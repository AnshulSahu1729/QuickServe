import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BellRing,
  Check,
  ChefHat,
  Clock,
  Flame,
  LogOut,
  MessageSquareText,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import ThemeToggle from '../customer/components/ThemeToggle.jsx'
import {
  getOrders,
  getServiceRequests,
  getStaff,
  resolveServiceRequest,
  updateOrder,
  updateOrderStatus,
} from '../../services/api.js'
import { ensureSocketConnected } from '../../services/socket.js'

const COLUMNS = [
  {
    key: 'RECEIVED',
    title: 'New Orders',
    badgeClass: 'bg-gold-soft text-gold-accent border-line-strong',
    next: 'ACCEPTED',
    nextLabel: 'Accept Order',
    icon: Clock,
  },
  {
    key: 'ACCEPTED',
    title: 'Accepted',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
    next: 'PREPARING',
    nextLabel: 'Start Preparing',
    icon: Flame,
  },
  {
    key: 'PREPARING',
    title: 'Preparing',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
    next: 'READY',
    nextLabel: 'Mark Ready',
    icon: ChefHat,
  },
  {
    key: 'READY',
    title: 'Ready to Serve',
    badgeClass: 'border-ready-border text-ready-ink bg-[var(--qs-ready-bg)]',
    next: 'SERVED',
    nextLabel: 'Mark Served',
    icon: Check,
  },
]

function parseEstimatedMinutes(estMinutes, itemCount = 1) {
  const str = String(estMinutes || '')
  const nums = str.match(/\d+/g)?.map(Number).filter(Number.isFinite) || []
  if (nums.length >= 2) return Math.max(5, Math.min(45, nums[1]))
  if (nums.length === 1) return Math.max(5, Math.min(45, nums[0]))
  return Math.max(12, Math.min(30, 10 + itemCount * 4))
}

function formatCountdown(secondsLeft) {
  const safe = Math.max(0, Math.floor(secondsLeft))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}m ${String(secs).padStart(2, '0')}s left`
}

function getRemainingSeconds(order, now, anchorMap) {
  const totalMins = parseEstimatedMinutes(order.estMinutes, order.items?.length || 1)
  const totalSec = totalMins * 60
  const baseTs = new Date(order.statusChangedAt || order.createdAt).getTime()
  const rawElapsedSec = Number.isFinite(baseTs) ? Math.max(0, (now - baseTs) / 1000) : 0

  // For genuinely stale demo timestamps (older than the prep window), anchor a fresh
  // realistic countdown on mount so tickets count down cleanly instead of showing 146m+
  let anchorTs = anchorMap.get(order._id)
  if (rawElapsedSec >= totalSec && !order.statusChangedAt) {
    if (!anchorTs) {
      anchorTs = now - Math.min(180, Math.floor(totalSec * 0.15)) * 1000
      anchorMap.set(order._id, anchorTs)
    }
    return {
      totalMins,
      remainingSec: Math.max(0, totalSec - (now - anchorTs) / 1000),
    }
  }

  return {
    totalMins,
    remainingSec: Math.max(0, totalSec - rawElapsedSec),
  }
}

function getPriority(orderStatus, remainingSec) {
  if (orderStatus === 'READY') {
    return {
      label: 'Ready',
      className: 'border-ready-border text-ready-ink bg-[var(--qs-ready-bg)]',
    }
  }
  if (remainingSec <= 0) {
    return {
      label: 'Due Now',
      className: 'luxury-error-banner',
    }
  }
  if (remainingSec <= 5 * 60) {
    return {
      label: 'Almost Due',
      className: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
    }
  }
  return {
    label: 'On Time',
    className: 'border-ready-border text-ready-ink bg-[var(--qs-ready-bg)]',
  }
}

export default function KitchenPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [kitchenStaff, setKitchenStaff] = useState([])
  const [serviceAlerts, setServiceAlerts] = useState([])
  const [now, setNow] = useState(Date.now())
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')
  const anchorMapRef = useRef(new Map())

  const showToast = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }, [])

  const loadData = useCallback(async () => {
    try {
      const [orderList, staffData, alertsList] = await Promise.all([
        getOrders(),
        getStaff(),
        getServiceRequests(),
      ])
      setOrders(orderList)
      setServiceAlerts(Array.isArray(alertsList) ? alertsList : [])
      setKitchenStaff(
        (staffData.staff || []).filter(
          (s) =>
            s.isActive &&
            ['Waiter', 'Chef', 'Kitchen Helper', 'Kitchen Staff', 'Manager', 'Admin', 'Owner / Admin', 'Owner'].includes(s.role),
        ),
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
    const timer = setInterval(() => setNow(Date.now()), 1000)

    // Live Socket.IO: join kitchen room for instant orders, status changes & waiter alerts
    const s = ensureSocketConnected()
    const join = () => s.emit('join-kitchen')
    const onNewOrder = (order) => {
      if (!order?._id) return
      setOrders((prev) => (prev.some((o) => o._id === order._id) ? prev : [order, ...prev]))
      showToast(`New order ${order.orderNumber} from Table ${order.tableNumber}!`)
    }
    const onOrderUpdated = (order) => {
      if (!order?._id) return
      setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)))
    }
    const onWaiterRequest = (req) => {
      if (!req?._id) return
      setServiceAlerts((prev) => (prev.some((r) => r._id === req._id) ? prev : [req, ...prev]))
      showToast(`Table ${req.tableNumber} ${req.type === 'REQUEST_BILL' ? 'requested the bill' : 'called a waiter'}!`)
    }
    const onWaiterResolved = (req) => {
      if (!req?._id) return
      setServiceAlerts((prev) => prev.filter((r) => r._id !== req._id))
    }

    join()
    s.on('connect', join)
    s.on('new-order', onNewOrder)
    s.on('order-status-updated', onOrderUpdated)
    s.on('waiter-request', onWaiterRequest)
    s.on('waiter-request-resolved', onWaiterResolved)

    return () => {
      clearInterval(timer)
      s.off('connect', join)
      s.off('new-order', onNewOrder)
      s.off('order-status-updated', onOrderUpdated)
      s.off('waiter-request', onWaiterRequest)
      s.off('waiter-request-resolved', onWaiterResolved)
    }
  }, [loadData, showToast])

  async function handleResolveAlert(alertId) {
    try {
      await resolveServiceRequest(alertId)
      setServiceAlerts((prev) => prev.filter((a) => a._id !== alertId))
      showToast('Service alert resolved')
    } catch {
      showToast('Could not resolve alert')
    }
  }

  const activeCount = useMemo(
    () =>
      orders.filter((o) =>
        ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.orderStatus),
      ).length,
    [orders],
  )

  async function handleAdvance(order, nextStatus) {
    const updated = await updateOrderStatus(order._id, nextStatus)
    setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)))
    window.dispatchEvent(new Event('quickserve-admin-updated'))
    const labelMap = {
      ACCEPTED: 'Accepted',
      PREPARING: 'Preparing',
      READY: 'Ready',
      SERVED: 'Served (cleared from board)',
    }
    showToast(`Order ${order.orderNumber} → ${labelMap[nextStatus] || nextStatus}`)
  }

  async function handleAssignStaff(order, staffId) {
    const updated = await updateOrder(order._id, { assignedStaffId: staffId })
    setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)))
    window.dispatchEvent(new Event('quickserve-admin-updated'))
    const person = kitchenStaff.find((s) => s._id === staffId)
    showToast(
      person
        ? `Assigned ${order.orderNumber} to ${person.name}`
        : `Unassigned chef from ${order.orderNumber}`,
    )
  }

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col">
      {/* Luxury Header matching Customer & Admin Panel */}
      <header className="sticky top-0 z-20 luxury-header-blur backdrop-blur-md border-b border-line px-4 sm:px-6 py-3">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="h-9 w-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink-secondary hover:text-ink hover:border-line-strong transition shrink-0"
              aria-label="Back to QuickServe Home"
              title="Back to QuickServe Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="text-[0.62rem] uppercase tracking-[0.22em] text-gold font-semibold">
                QuickServe · Kitchen Display
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink leading-none truncate">
                Live Kitchen Board
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ready-border bg-[var(--qs-ready-bg)] text-ready-ink text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-veg animate-soft-pulse" />
              {activeCount} Live Ticket{activeCount === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={loadData}
              className="h-9 px-3 rounded-full border border-line-strong bg-surface hover:bg-surface-soft text-xs font-medium text-ink inline-flex items-center gap-1.5 transition cursor-pointer"
              title="Refresh orders"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout()
                navigate('/login', { replace: true })
              }}
              className="h-9 px-3 rounded-full border border-line-strong bg-surface hover:bg-surface-soft hover:text-nonveg text-xs font-medium text-ink-secondary inline-flex items-center gap-1.5 transition cursor-pointer"
              title={user ? `Sign out (${user.email})` : 'Sign out'}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Live Service Alerts Strip (Call Waiter / Request Bill) */}
      {serviceAlerts.length > 0 && (
        <div
          role="region"
          aria-label="Service alerts"
          className="border-b border-line-strong bg-gold-soft px-4 sm:px-6 py-2.5"
        >
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center gap-2">
            {serviceAlerts.map((alert) => (
              <div
                key={alert._id}
                className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink luxury-shadow"
              >
                <BellRing className="h-3.5 w-3.5 text-gold animate-soft-pulse" aria-hidden="true" />
                <span>
                  Table <strong>{alert.tableNumber}</strong>{' '}
                  {alert.type === 'REQUEST_BILL' ? 'requested the bill' : 'requested a waiter'}
                </span>
                <button
                  type="button"
                  onClick={() => handleResolveAlert(alert._id)}
                  className="rounded-full bg-gold-btn px-2.5 py-0.5 text-[0.68rem] font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition cursor-pointer"
                >
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4-Column Responsive Kanban Board */}
      <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-surface border border-line animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((col) => {
              const list = orders.filter((o) => o.orderStatus === col.key)
              const NextIcon = col.icon
              return (
                <section key={col.key} className="space-y-3 min-w-0">
                  {/* Column header */}
                  <div className="bg-surface border border-line rounded-2xl px-4 py-3 flex items-center justify-between luxury-shadow">
                    <h2 className="font-display text-xl font-semibold text-ink truncate">
                      {col.title}
                    </h2>
                    <span
                      className={`inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full text-xs font-bold border ${col.badgeClass}`}
                    >
                      {list.length}
                    </span>
                  </div>

                  {/* Tickets */}
                  {list.length === 0 ? (
                    <div className="bg-surface rounded-2xl border border-line p-8 h-[390px] flex flex-col items-center justify-center text-center luxury-shadow">
                      <div className="h-11 w-11 rounded-2xl bg-surface-soft border border-line flex items-center justify-center text-gold mx-auto mb-2.5">
                        <UtensilsCrossed className="h-5 w-5" />
                      </div>
                      <p className="font-display text-lg font-semibold text-ink">Queue clear</p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        No {col.title.toLowerCase()} right now.
                      </p>
                    </div>
                  ) : (
                    list.map((order) => {
                      const { totalMins, remainingSec } = getRemainingSeconds(order, now, anchorMapRef.current)
                      const priority = getPriority(order.orderStatus, remainingSec)
                      return (
                        <article
                          key={order._id}
                          className={`rounded-2xl border p-4 flex flex-col h-[390px] luxury-shadow transition ${
                            col.key === 'READY'
                              ? 'luxury-ready-card'
                              : 'bg-surface border-line-strong'
                          }`}
                        >
                          {/* Ticket header */}
                          <div className="flex items-start justify-between gap-2 shrink-0">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-display text-2xl font-semibold text-ink leading-none">
                                  {order.orderNumber}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[0.7rem] font-semibold border ${col.badgeClass}`}
                                >
                                  Table {order.tableNumber}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-ink-muted mt-1.5">
                                {col.key === 'READY' ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-veg shrink-0" />
                                    <span className="font-medium text-ready-ink">Ready to serve</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="h-3.5 w-3.5 text-gold shrink-0" />
                                    <span className="font-mono font-medium text-ink">
                                      {remainingSec > 0 ? formatCountdown(remainingSec) : '0m 00s left'}
                                    </span>
                                    <span>· ~{totalMins}m est</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-bold uppercase tracking-[0.04em] border shrink-0 ${priority.className}`}
                            >
                              {priority.label}
                            </span>
                          </div>

                          {/* Ordered items (flex-1 keeps footer aligned across all cards) */}
                          <ul className="flex-1 min-h-0 overflow-y-auto space-y-2 border-y border-line my-3 py-3 pr-1">
                            {(order.items || []).map((item, idx) => (
                              <li
                                key={`${item.menuItemId || item.name}_${idx}`}
                                className="flex items-start gap-2.5 text-sm"
                              >
                                <span className="min-w-7 text-center px-1.5 py-0.5 rounded-lg bg-gold-soft border border-line text-gold-accent text-xs font-bold shrink-0">
                                  {item.quantity}×
                                </span>
                                <span className="text-ink font-semibold leading-snug">
                                  {item.name}
                                </span>
                              </li>
                            ))}
                          </ul>

                          {/* Aligned Card Footer */}
                          <div className="mt-auto space-y-3 shrink-0">
                            {/* Special Instructions (uniform height) */}
                            <div className="h-[68px] p-2.5 rounded-xl bg-surface-soft border border-line text-xs text-ink-secondary flex items-start gap-2 overflow-y-auto">
                              <MessageSquareText className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <span className="block text-[0.62rem] uppercase tracking-[0.1em] text-ink-muted font-semibold">
                                  Special Instructions
                                </span>
                                <span className="text-ink-secondary leading-snug block">
                                  {order.specialInstructions || 'No special instructions'}
                                </span>
                              </div>
                            </div>

                            {/* Chef / Waiter Assignment Dropdown */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`chef-${order._id}`}
                                className="block text-[0.65rem] uppercase tracking-[0.08em] font-semibold text-ink-muted"
                              >
                                {col.key === 'READY' ? 'Assigned Waiter (Serving)' : 'Assigned Chef / Staff'}
                              </label>
                              <select
                                id={`chef-${order._id}`}
                                value={order.assignedStaffId || ''}
                                onChange={(e) => handleAssignStaff(order, e.target.value)}
                                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-xs font-medium text-ink focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-gold-soft cursor-pointer"
                              >
                                <option value="">Unassigned</option>
                                <optgroup label="Waiters (Serving)">
                                  {kitchenStaff
                                    .filter((s) => s.role === 'Waiter')
                                    .map((s) => (
                                      <option key={s._id} value={s._id}>
                                        {s.name} (Waiter)
                                      </option>
                                    ))}
                                </optgroup>
                                <optgroup label="Kitchen & Management">
                                  {kitchenStaff
                                    .filter((s) => s.role !== 'Waiter')
                                    .map((s) => (
                                      <option key={s._id} value={s._id}>
                                        {s.name} ({s.role})
                                      </option>
                                    ))}
                                </optgroup>
                              </select>
                            </div>

                            {/* One-Tap Status Progression */}
                            <button
                              type="button"
                              onClick={() => handleAdvance(order, col.next)}
                              className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-gold-btn hover:bg-gold-btn-hover text-gold-btn-ink text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <NextIcon className="h-4 w-4" />
                              {col.nextLabel}
                            </button>
                          </div>
                        </article>
                      )
                    })
                  )}
                </section>
              )
            })}
          </div>
        )}
      </main>

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-slide-up">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-line-strong luxury-shadow text-sm font-medium text-ink">
            <Check className="h-4 w-4 text-gold shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  )
}
