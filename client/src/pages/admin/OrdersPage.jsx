import { useEffect, useMemo, useState } from 'react'
import { Check, ClipboardList, Eye, Search, X } from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  EmptyState,
  inputClass,
  Modal,
  StatusBadge,
  Toast,
} from './components/AdminUI.jsx'
import { getOrders, getSettings, updateOrderStatus } from '../../services/api.js'
import {
  formatDateTime,
  formatMoney,
  getOrderStatusMeta,
  ORDER_STATUS_OPTIONS,
} from './adminUtils.js'

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const [data, settings] = await Promise.all([getOrders(), getSettings()])
    setOrders(data)
    setCurrency(settings.currency || 'INR')
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    return orders.filter((ord) => {
      if (statusFilter !== 'ALL' && ord.orderStatus !== statusFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        String(ord.orderNumber).toLowerCase().includes(q) ||
        `table ${ord.tableNumber}`.includes(q) ||
        (ord.items || []).some((i) => i.name.toLowerCase().includes(q))
      )
    })
  }, [orders, statusFilter, search])

  async function handleStatusChange(orderId, nextStatus) {
    const updated = await updateOrderStatus(orderId, nextStatus)
    setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)))
    if (selectedOrder?._id === orderId) setSelectedOrder(updated)
    notifyAdminUpdated()
    showToast(`Order ${updated.orderNumber} updated to ${getOrderStatusMeta(nextStatus).label}`)
  }

  return (
    <AdminLayout
      title="Orders Management"
      subtitle="Review, accept, reject, filter, and track every customer order"
    >
      <Card className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, table, or dish..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="text-xs text-ink-muted font-medium">
            Showing {filtered.length} of {orders.length} orders
          </div>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
            }`}
          >
            All ({orders.length})
          </button>
          {ORDER_STATUS_OPTIONS.map((opt) => {
            const count = orders.filter((o) => o.orderStatus === opt.key).length
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  statusFilter === opt.key
                    ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                    : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
                }`}
              >
                {opt.label} ({count})
              </button>
            )
          })}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No matching orders"
            description="Try clearing the search query or selecting a different status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Table</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Placed</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((ord) => {
                  const meta = getOrderStatusMeta(ord.orderStatus)
                  return (
                    <tr key={ord._id} className="hover:bg-surface-soft/50 transition">
                      <td className="px-5 py-3.5 font-semibold text-ink">{ord.orderNumber}</td>
                      <td className="px-4 py-3.5 text-ink-secondary">Table {ord.tableNumber}</td>
                      <td className="px-4 py-3.5 text-ink-secondary max-w-[220px] truncate">
                        {(ord.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-ink">
                        {formatMoney(ord.totalAmount, currency)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={ord.paymentStatus === 'PAID' ? 'green' : 'amber'}>
                          {ord.paymentStatus} · {ord.paymentMethod || 'CASH'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Update status for ${ord.orderNumber}`}
                          value={ord.orderStatus}
                          onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                          className="rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-semibold text-ink focus:outline-none focus:border-line-strong cursor-pointer"
                        >
                          {ORDER_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(ord.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {ord.orderStatus === 'RECEIVED' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleStatusChange(ord._id, 'ACCEPTED')}
                                title="Accept order"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleStatusChange(ord._id, 'CANCELLED')}
                                title="Reject order"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setSelectedOrder(ord)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
        subtitle={
          selectedOrder
            ? `Table ${selectedOrder.tableNumber} · Placed ${formatDateTime(selectedOrder.createdAt)}`
            : ''
        }
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-soft border border-line">
              <div className="flex items-center gap-2">
                <StatusBadge tone={getOrderStatusMeta(selectedOrder.orderStatus).tone}>
                  {getOrderStatusMeta(selectedOrder.orderStatus).label}
                </StatusBadge>
                <StatusBadge tone={selectedOrder.paymentStatus === 'PAID' ? 'green' : 'amber'}>
                  {selectedOrder.paymentStatus}
                </StatusBadge>
              </div>
              <span className="text-xs font-medium text-ink-secondary">
                Method: {selectedOrder.paymentMethod || 'CASH'}
              </span>
            </div>

            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
              {(selectedOrder.items || []).map((item, idx) => (
                <div key={`${item.menuItemId}_${idx}`} className="px-4 py-3 flex items-center justify-between gap-3 text-sm bg-surface">
                  <div>
                    <div className="font-medium text-ink">
                      {item.quantity}× {item.name}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {formatMoney(item.price, currency)} each
                    </div>
                  </div>
                  <span className="font-semibold text-ink">
                    {formatMoney(item.subtotal ?? item.price * item.quantity, currency)}
                  </span>
                </div>
              ))}
              <div className="px-4 py-3 flex items-center justify-between bg-surface-alt font-semibold text-ink">
                <span>Total Amount</span>
                <span className="font-display text-2xl">
                  {formatMoney(selectedOrder.totalAmount, currency)}
                </span>
              </div>
            </div>

            {selectedOrder.specialInstructions && (
              <div className="p-3 rounded-xl bg-gold-soft border border-line text-xs text-ink-secondary">
                <span className="font-semibold text-gold-accent">Special Instructions: </span>
                {selectedOrder.specialInstructions}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Update Order Status
              </div>
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUS_OPTIONS.map((opt) => (
                  <Button
                    key={opt.key}
                    size="sm"
                    variant={selectedOrder.orderStatus === opt.key ? 'primary' : 'secondary'}
                    onClick={() => handleStatusChange(selectedOrder._id, opt.key)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
