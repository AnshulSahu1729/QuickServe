import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  Flame,
  IndianRupee,
  Table2,
  UtensilsCrossed,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import AdminLayout from './components/AdminLayout.jsx'
import { Card, KpiCard, StatusBadge } from './components/AdminUI.jsx'
import { getDashboardStats, getSettings } from '../../services/api.js'
import {
  formatMoney,
  formatRelativeTime,
  getOrderStatusMeta,
} from './adminUtils.js'

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [data, settings] = await Promise.all([
          getDashboardStats(),
          getSettings(),
        ])
        if (!active) return
        setStats(data)
        setCurrency(settings.currency || 'INR')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    const onUpdate = () => load()
    window.addEventListener('quickserve-admin-updated', onUpdate)
    return () => {
      active = false
      window.removeEventListener('quickserve-admin-updated', onUpdate)
    }
  }, [])

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Live overview of orders, tables, revenue, menu, and kitchen alerts"
    >
      {loading || !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-surface border border-line animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Total Orders Today"
              value={stats.totalOrdersToday}
              hint={`${stats.staffOnShift} staff currently on shift`}
              icon={ClipboardList}
              accent
            />
            <KpiCard
              label="Active Orders"
              value={stats.activeOrders}
              hint="Orders in progress across kitchen & tables"
              icon={Flame}
            />
            <KpiCard
              label="Today's Revenue"
              value={formatMoney(stats.todayRevenue, currency)}
              hint="Excludes cancelled orders"
              icon={IndianRupee}
              accent
            />
            <KpiCard
              label="Available Tables"
              value={stats.availableTables}
              hint={`Out of ${stats.totalTables} total tables`}
              icon={Table2}
            />
            <KpiCard
              label="Occupied Tables"
              value={stats.occupiedTables}
              hint="Currently dining guests"
              icon={Table2}
            />
            <KpiCard
              label="Total Menu Items"
              value={stats.totalMenuItems}
              hint={
                stats.unavailableMenuItems > 0
                  ? `${stats.unavailableMenuItems} currently out of stock`
                  : 'All dishes available'
              }
              icon={UtensilsCrossed}
            />
          </div>

          {/* Sales Chart + Popular Dishes */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Today&apos;s Sales Trend
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Revenue flow throughout the day
                  </p>
                </div>
                <Link
                  to="/admin/reports"
                  className="text-xs font-semibold text-gold hover:underline inline-flex items-center gap-1"
                >
                  Full reports <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.salesSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="qsGoldFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8c6622" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#8c6622" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,102,34,0.16)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--qs-ink-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--qs-ink-muted)' }} axisLine={false} tickLine={false} width={52} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--qs-surface)',
                        borderColor: 'var(--qs-line-strong)',
                        borderRadius: '12px',
                        color: 'var(--qs-ink)',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [formatMoney(val, currency), 'Revenue']}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#8c6622"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#qsGoldFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Popular Dishes
                  </h2>
                  <p className="text-xs text-ink-muted">Top ordered items today</p>
                </div>
                <Link
                  to="/admin/menu"
                  className="text-xs font-semibold text-gold hover:underline"
                >
                  Menu
                </Link>
              </div>
              <div className="space-y-3 flex-1">
                {stats.popularDishes.length === 0 ? (
                  <p className="text-sm text-ink-muted">No orders recorded yet.</p>
                ) : (
                  stats.popularDishes.map((dish, idx) => (
                    <div
                      key={dish.name}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-soft border border-line"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-6 w-6 rounded-lg bg-gold-soft border border-line text-xs font-semibold text-gold-accent flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink truncate">{dish.name}</div>
                          <div className="text-[0.72rem] text-ink-muted">{dish.quantity} ordered</div>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-ink shrink-0">
                        {formatMoney(dish.revenue, currency)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Live Orders + Low Stock & Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 overflow-hidden">
              <div className="p-5 border-b border-line flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    Live Orders
                  </h2>
                  <p className="text-xs text-ink-muted">Latest incoming &amp; active orders</p>
                </div>
                <Link
                  to="/admin/orders"
                  className="text-xs font-semibold text-gold hover:underline inline-flex items-center gap-1"
                >
                  Manage all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                      <th className="px-5 py-3 font-semibold">Order</th>
                      <th className="px-4 py-3 font-semibold">Table</th>
                      <th className="px-4 py-3 font-semibold">Items</th>
                      <th className="px-4 py-3 font-semibold">Total</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {stats.recentOrders.map((ord) => {
                      const meta = getOrderStatusMeta(ord.orderStatus)
                      return (
                        <tr key={ord._id} className="hover:bg-surface-soft/60 transition">
                          <td className="px-5 py-3.5 font-semibold text-ink">{ord.orderNumber}</td>
                          <td className="px-4 py-3.5 text-ink-secondary">Table {ord.tableNumber}</td>
                          <td className="px-4 py-3.5 text-ink-secondary">
                            {ord.items?.reduce((s, i) => s + i.quantity, 0) || 0} items
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-ink">
                            {formatMoney(ord.totalAmount, currency)}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-ink-muted whitespace-nowrap">
                            {formatRelativeTime(ord.createdAt)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-6">
              {/* Low Stock Alerts */}
              <Card className="p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-gold" />
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Low-Stock Alerts
                    </h2>
                  </div>
                  <Link to="/admin/inventory" className="text-xs font-semibold text-gold hover:underline">
                    Restock
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {stats.lowStockItems.length === 0 ? (
                    <p className="text-xs text-ink-muted">All ingredients are well stocked.</p>
                  ) : (
                    stats.lowStockItems.slice(0, 4).map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-soft border border-line"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink truncate">{item.name}</div>
                          <div className="text-[0.72rem] text-ink-muted">
                            Min: {item.minThreshold} {item.unit}
                          </div>
                        </div>
                        <StatusBadge tone={item.quantity === 0 ? 'red' : 'amber'}>
                          {item.quantity === 0 ? 'Out' : `${item.quantity} ${item.unit}`}
                        </StatusBadge>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              {/* Recent Activity */}
              <Card className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="h-4 w-4 text-gold" />
                  <h2 className="font-display text-xl font-semibold text-ink">
                    Recent Activity
                  </h2>
                </div>
                <div className="space-y-3">
                  {stats.recentActivity.map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-3 text-xs">
                      <span className="text-ink-secondary">{act.text}</span>
                      <span className="text-ink-muted whitespace-nowrap shrink-0">
                        {formatRelativeTime(act.time)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  )
}
