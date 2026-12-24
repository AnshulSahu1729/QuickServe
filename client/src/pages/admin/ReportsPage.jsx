import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BarChart3,
  Download,
  FileDown,
  IndianRupee,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react'
import AdminLayout from './components/AdminLayout.jsx'
import { Button, Card, KpiCard, StatusBadge, Toast } from './components/AdminUI.jsx'
import { getReportsData, getSettings } from '../../services/api.js'
import {
  downloadCsv,
  exportReportPdf,
  formatMoney,
} from './adminUtils.js'

const PIE_COLORS = ['#8c6622', '#b88b3a', '#4e4234', '#1b7a4e', '#a62c3c', '#6c5e4d']

export default function ReportsPage() {
  const [range, setRange] = useState('daily')
  const [report, setReport] = useState(null)
  const [currency, setCurrency] = useState('INR')
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  useEffect(() => {
    let active = true
    async function load() {
      const [data, settings] = await Promise.all([getReportsData(range), getSettings()])
      if (!active) return
      setReport(data)
      setCurrency(settings.currency || 'INR')
    }
    load()
    return () => {
      active = false
    }
  }, [range])

  function handleExportCsv() {
    if (!report) return
    downloadCsv(
      `quickserve-${range}-report.csv`,
      ['Period', 'Orders', `Revenue (${currency})`],
      report.salesSeries.map((row) => [row.label, row.orders, row.revenue]),
    )
    showToast(`Exported ${range} sales CSV`)
  }

  function handleExportPdf() {
    if (!report) return
    exportReportPdf({
      title: `Sales & Analytics Report (${range.toUpperCase()})`,
      subtitle: `Generated on ${new Date().toLocaleString()} · QuickServe Admin Panel`,
      summaryRows: [
        ['Total Revenue', formatMoney(report.totalRevenue, currency)],
        ['Total Orders', String(report.totalOrders)],
        ['Average Order Value', formatMoney(report.avgOrderValue, currency)],
        ['Live Order Revenue', formatMoney(report.liveOrderRevenue, currency)],
      ],
      tableHeaders: ['Period', 'Orders', 'Revenue'],
      tableRows: report.salesSeries.map((row) => [
        row.label,
        row.orders,
        formatMoney(row.revenue, currency),
      ]),
    })
    showToast(`Exported ${range} report PDF`)
  }

  return (
    <AdminLayout
      title="Reports & Analytics"
      subtitle="Sales trends, popular dishes, category & table revenue, and payment reports"
    >
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-surface-soft border border-line w-fit">
          {[
            { key: 'daily', label: 'Daily' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                range === opt.key
                  ? 'bg-gold-btn text-gold-btn-ink'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleExportCsv} disabled={!report}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={handleExportPdf} disabled={!report}>
            <FileDown className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </Card>

      {!report ? (
        <div className="h-64 rounded-2xl bg-surface border border-line animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Total Revenue"
              value={formatMoney(report.totalRevenue, currency)}
              hint={`${range.charAt(0).toUpperCase() + range.slice(1)} period`}
              icon={IndianRupee}
              accent
            />
            <KpiCard
              label="Total Orders"
              value={report.totalOrders}
              hint={`${report.liveOrderCount} live orders included`}
              icon={ShoppingBag}
            />
            <KpiCard
              label="Avg. Order Value"
              value={formatMoney(report.avgOrderValue, currency)}
              icon={TrendingUp}
            />
            <KpiCard
              label="Top Category"
              value={report.categorySales[0]?.category || '—'}
              hint={
                report.categorySales[0]
                  ? formatMoney(report.categorySales[0].revenue, currency)
                  : ''
              }
              icon={BarChart3}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 p-5">
              <h2 className="font-display text-2xl font-semibold text-ink mb-1">
                {range.charAt(0).toUpperCase() + range.slice(1)} Sales Revenue
              </h2>
              <p className="text-xs text-ink-muted mb-4">
                Includes baseline history plus current live orders
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.salesSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,102,34,0.16)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--qs-ink-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--qs-ink-muted)' }} axisLine={false} tickLine={false} width={60} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--qs-surface)',
                        borderColor: 'var(--qs-line-strong)',
                        borderRadius: '12px',
                        color: 'var(--qs-ink)',
                        fontSize: '12px',
                      }}
                      formatter={(val, name) => [
                        name === 'revenue' ? formatMoney(val, currency) : val,
                        name === 'revenue' ? 'Revenue' : 'Orders',
                      ]}
                    />
                    <Bar dataKey="revenue" fill="#8c6622" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 flex flex-col">
              <h2 className="font-display text-2xl font-semibold text-ink mb-1">
                Category-Wise Sales
              </h2>
              <p className="text-xs text-ink-muted mb-3">Revenue share from live orders</p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report.categorySales}
                      dataKey="revenue"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {report.categorySales.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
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
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {report.categorySales.slice(0, 5).map((cat, idx) => (
                  <div key={cat.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-ink-secondary truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate">{cat.category}</span>
                    </span>
                    <span className="font-semibold text-ink shrink-0">
                      {formatMoney(cat.revenue, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {/* Popular Dishes */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-line">
                <h3 className="font-display text-xl font-semibold text-ink">Popular Dishes</h3>
              </div>
              <div className="divide-y divide-line">
                {report.popularDishes.slice(0, 6).map((d) => (
                  <div key={d.name} className="px-4 py-3 flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">{d.name}</div>
                      <div className="text-xs text-ink-muted">{d.quantity} sold</div>
                    </div>
                    <span className="font-semibold text-ink shrink-0">
                      {formatMoney(d.revenue, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Table-Wise Sales */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-line">
                <h3 className="font-display text-xl font-semibold text-ink">Table-Wise Sales</h3>
              </div>
              <div className="divide-y divide-line">
                {report.tableSales.map((t) => (
                  <div key={t.table} className="px-4 py-3 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-ink">{t.table}</div>
                      <div className="text-xs text-ink-muted">{t.orders} orders</div>
                    </div>
                    <span className="font-semibold text-ink">
                      {formatMoney(t.revenue, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Payment Reports */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-line">
                <h3 className="font-display text-xl font-semibold text-ink">Payment Reports</h3>
              </div>
              <div className="divide-y divide-line">
                {report.paymentReports.map((p) => (
                  <div key={p.method} className="px-4 py-3 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink">{p.method}</span>
                      <span className="font-semibold text-ink">
                        {formatMoney(p.amount, currency)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{p.count} orders</span>
                      <div className="flex gap-1.5">
                        <StatusBadge tone="green">Paid {formatMoney(p.paid, currency)}</StatusBadge>
                        {p.pending > 0 && (
                          <StatusBadge tone="amber">Due {formatMoney(p.pending, currency)}</StatusBadge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
