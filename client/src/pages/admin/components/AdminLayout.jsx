import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PartyPopper,
  QrCode,
  Settings,
  Table2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext.jsx'
import ThemeToggle from '../../customer/components/ThemeToggle.jsx'
import { getNotifications, getSettings } from '../../../services/api.js'
import { ensureSocketConnected } from '../../../services/socket.js'

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/admin/inventory', label: 'Inventory', icon: Package },
  { to: '/admin/tables', label: 'Tables', icon: Table2 },
  { to: '/admin/halls', label: 'Party Hall', icon: PartyPopper },
  { to: '/admin/qr-codes', label: 'QR Codes', icon: QrCode },
  { to: '/admin/staff', label: 'Staff', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminLayout({ children, title, subtitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [hotelName, setHotelName] = useState('QuickServe')
  const [adminName, setAdminName] = useState('Admin')
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const displayName = user?.name || adminName
  const displayRole = user?.role === 'MANAGER' ? 'Manager' : 'Owner / Admin'

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen])

  useEffect(() => {
    let active = true
    async function loadMeta() {
      try {
        const [{ notifications }, settings] = await Promise.all([
          getNotifications(),
          getSettings(),
        ])
        if (!active) return
        setUnreadCount(notifications.filter((n) => !n.read).length)
        if (settings?.hotelName) setHotelName(settings.hotelName)
        if (settings?.adminName) setAdminName(settings.adminName)
      } catch {
        // Non-blocking navbar meta
      }
    }
    loadMeta()
    const onRefresh = () => loadMeta()
    window.addEventListener('quickserve-admin-updated', onRefresh)

    // Live Socket.IO: join admin room for real-time order & notification refreshes
    const s = ensureSocketConnected()
    const join = () => s.emit('join-admin')
    const notify = () => window.dispatchEvent(new Event('quickserve-admin-updated'))
    join()
    s.on('connect', join)
    s.on('new-order', notify)
    s.on('order-status-updated', notify)
    s.on('admin-notification', notify)
    s.on('waiter-request', notify)

    return () => {
      active = false
      window.removeEventListener('quickserve-admin-updated', onRefresh)
      s.off('connect', join)
      s.off('new-order', notify)
      s.off('order-status-updated', notify)
      s.off('admin-notification', notify)
      s.off('waiter-request', notify)
    }
  }, [location.pathname])

  const activeItem = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))
  const pageTitle = title || activeItem?.label || 'Admin Panel'

  return (
    <div className="min-h-dvh bg-bg text-ink flex overflow-x-clip">
      {/* Mobile & tablet portrait backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed left sidebar (drawer on mobile/tablet portrait, compact rail on tablet landscape, full on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-56 xl:w-64 bg-surface border-r border-line flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 xl:px-5 border-b border-line flex items-center justify-between gap-2 shrink-0">
          <Link to="/admin/dashboard" className="min-w-0">
            <div className="text-[0.6rem] uppercase tracking-[0.22em] text-gold font-semibold">
              Admin Panel
            </div>
            <div className="font-display text-xl font-semibold text-ink leading-tight truncate">
              {hotelName}
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-soft cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-gold-soft text-gold-accent border border-line-strong'
                    : 'text-ink-secondary hover:text-ink hover:bg-surface-soft border border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {showBadge && unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[0.7rem] font-semibold bg-gold-btn text-gold-btn-ink">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-line shrink-0 space-y-2">
          <Link
            to="/"
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-surface-soft transition"
          >
            <span>Switch Interface</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className="px-3 py-2 rounded-xl bg-surface-soft border border-line flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-gold-soft border border-line-strong flex items-center justify-center text-xs font-semibold text-gold-accent shrink-0">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-ink truncate">{displayName}</div>
              <div className="text-[0.68rem] text-ink-muted truncate">{displayRole}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout()
              navigate('/login', { replace: true })
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-nonveg hover:bg-surface-soft transition cursor-pointer"
          >
            <span>Sign Out</span>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 lg:pl-56 xl:pl-64 flex flex-col">
        {/* Clean top navbar */}
        <header className="sticky top-0 z-20 h-16 bg-surface/92 backdrop-blur-md border-b border-line px-4 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl border border-line bg-surface-soft text-ink hover:border-line-strong transition cursor-pointer shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink leading-none truncate">
                {pageTitle}
              </h1>
              {subtitle && (
                <p className="text-xs text-ink-muted mt-0.5 truncate hidden md:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/admin/notifications"
              className="relative h-9 w-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink-secondary hover:text-ink hover:border-line-strong transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-gold-btn text-gold-btn-ink text-[0.62rem] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto space-y-5 lg:space-y-6">
          {children}
        </main>
      </div>
    </div>
  )
}

export function notifyAdminUpdated() {
  window.dispatchEvent(new Event('quickserve-admin-updated'))
}
