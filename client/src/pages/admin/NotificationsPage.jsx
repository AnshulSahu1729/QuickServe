import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ChefHat,
  ClipboardList,
  MessageCircle,
  Trash2,
} from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  EmptyState,
  Field,
  inputClass,
  StatusBadge,
  Toast,
  ToggleSwitch,
} from './components/AdminUI.jsx'
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateWhatsAppSettings,
} from '../../services/api.js'
import { formatRelativeTime } from './adminUtils.js'

const TYPE_META = {
  ORDER: { label: 'Order', tone: 'gold', icon: ClipboardList },
  KITCHEN: { label: 'Kitchen', tone: 'info', icon: ChefHat },
  STOCK: { label: 'Low Stock', tone: 'red', icon: AlertTriangle },
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [whatsapp, setWhatsapp] = useState({
    enabled: true,
    businessPhone: '',
    newOrderAlerts: true,
    kitchenReadyAlerts: true,
    lowStockAlerts: true,
    dailySalesSummary: false,
  })
  const [filter, setFilter] = useState('ALL')
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const data = await getNotifications()
    setNotifications(data.notifications)
    setWhatsapp(data.whatsapp)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (filter === 'ALL') return notifications
    if (filter === 'UNREAD') return notifications.filter((n) => !n.read)
    return notifications.filter((n) => n.type === filter)
  }, [notifications, filter])

  const unreadCount = notifications.filter((n) => !n.read).length

  async function handleRead(id) {
    const next = await markNotificationRead(id)
    setNotifications(next)
    notifyAdminUpdated()
  }

  async function handleMarkAll() {
    const next = await markAllNotificationsRead()
    setNotifications(next)
    notifyAdminUpdated()
    showToast('All notifications marked as read')
  }

  async function handleDelete(id) {
    const next = await deleteNotification(id)
    setNotifications(next)
    notifyAdminUpdated()
  }

  async function handleWhatsAppChange(updates) {
    const next = await updateWhatsAppSettings(updates)
    setWhatsapp(next)
    showToast('WhatsApp alert settings saved')
  }

  return (
    <AdminLayout
      title="Notifications"
      subtitle="Live order alerts, kitchen pings, low-stock warnings, and WhatsApp preferences"
    >
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Notifications Feed */}
        <div className="xl:col-span-2 space-y-4">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'ALL', label: `All (${notifications.length})` },
                { key: 'UNREAD', label: `Unread (${unreadCount})` },
                { key: 'ORDER', label: 'Orders' },
                { key: 'KITCHEN', label: 'Kitchen' },
                { key: 'STOCK', label: 'Low Stock' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    filter === tab.key
                      ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                      : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <Button size="sm" variant="secondary" onClick={handleMarkAll}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            )}
          </Card>

          <Card className="divide-y divide-line overflow-hidden">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="You're all caught up"
                description="No alerts match the current filter."
              />
            ) : (
              filtered.map((n) => {
                const meta = TYPE_META[n.type] || TYPE_META.ORDER
                const Icon = meta.icon
                return (
                  <div
                    key={n._id}
                    className={`p-4 flex items-start gap-3 transition ${
                      !n.read ? 'bg-gold-soft/45' : 'bg-surface'
                    }`}
                  >
                    <div className="h-9 w-9 rounded-xl bg-surface-alt border border-line flex items-center justify-center text-gold shrink-0 mt-0.5">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-ink">{n.title}</span>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                        {!n.read && (
                          <span className="h-2 w-2 rounded-full bg-gold-btn" aria-label="Unread" />
                        )}
                      </div>
                      <p className="text-xs text-ink-secondary mt-1">{n.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-[0.72rem] text-ink-muted">
                        <span>{formatRelativeTime(n.createdAt)}</span>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => handleRead(n._id)}
                            className="font-semibold text-gold hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(n._id)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-nonveg hover:bg-surface-soft cursor-pointer"
                      aria-label="Delete notification"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )
              })
            )}
          </Card>
        </div>

        {/* WhatsApp Notification Settings */}
        <Card className="p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-gold" />
                <h2 className="font-display text-2xl font-semibold text-ink">
                  WhatsApp Alerts
                </h2>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Instant owner &amp; kitchen alerts (ready for V2 WhatsApp API wiring)
              </p>
            </div>
            <ToggleSwitch
              checked={whatsapp.enabled}
              onChange={(v) => handleWhatsAppChange({ enabled: v })}
              label="Enable WhatsApp alerts"
            />
          </div>

          <Field label="WhatsApp Business Number">
            <input
              type="tel"
              value={whatsapp.businessPhone}
              onChange={(e) => setWhatsapp((p) => ({ ...p, businessPhone: e.target.value }))}
              onBlur={() => handleWhatsAppChange({ businessPhone: whatsapp.businessPhone })}
              placeholder="+91 98201 XXXXX"
              className={inputClass}
            />
          </Field>

          <div className="space-y-3 pt-2 border-t border-line">
            {[
              { key: 'newOrderAlerts', label: 'New Order Alerts', desc: 'Ping when a guest places an order' },
              { key: 'kitchenReadyAlerts', label: 'Kitchen Ready Alerts', desc: 'Notify when dishes are ready to serve' },
              { key: 'lowStockAlerts', label: 'Low-Stock Alerts', desc: 'Warn when ingredients drop below minimum' },
              { key: 'dailySalesSummary', label: 'Daily Sales Summary', desc: 'End-of-day revenue snapshot at 11 PM' },
            ].map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-ink">{row.label}</div>
                  <div className="text-[0.72rem] text-ink-muted">{row.desc}</div>
                </div>
                <ToggleSwitch
                  checked={Boolean(whatsapp[row.key])}
                  disabled={!whatsapp.enabled}
                  onChange={(v) => handleWhatsAppChange({ [row.key]: v })}
                  label={row.label}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
