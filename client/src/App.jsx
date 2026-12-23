import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { CartProvider } from './context/CartContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import ThemeToggle from './pages/customer/components/ThemeToggle.jsx'
import MenuPage from './pages/customer/MenuPage.jsx'
import CartPage from './pages/customer/CartPage.jsx'
import OrderTrackingPage from './pages/customer/OrderTrackingPage.jsx'
import BillPage from './pages/customer/BillPage.jsx'

function PlaceholderPage({ title, route, owner }) {
  return (
    <div className="min-h-dvh bg-bg flex items-center justify-center p-6 text-ink">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-line p-6 luxury-shadow space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            {owner}
          </p>
          <ThemeToggle />
        </div>
        <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
        <p className="text-sm text-ink-secondary">
          Placeholder for{' '}
          <code className="bg-surface-soft border border-line px-1.5 py-0.5 rounded text-gold-accent">
            {route}
          </code>
        </p>
        <Link to="/" className="inline-block text-sm font-medium text-gold hover:underline">
          ← Back to QuickServe links
        </Link>
      </div>
    </div>
  )
}

function Home() {
  return (
    <div className="min-h-dvh luxury-hero-glow flex items-center justify-center p-6 text-ink">
      <div className="max-w-lg w-full bg-surface/95 rounded-3xl border border-line-strong p-8 luxury-shadow space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.68rem] uppercase tracking-[0.26em] text-gold font-medium">
              Smart QR Ordering
            </p>
            <h1 className="font-display text-4xl font-semibold text-ink mt-1">
              QuickServe
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Choose an interface to preview
            </p>
          </div>
          <ThemeToggle />
        </div>
        <div className="grid gap-3">
          <Link
            to="/table/tbl_8f7a92"
            className="block rounded-2xl border border-line-strong bg-surface-alt p-4 hover:border-gold transition"
          >
            <div className="font-display text-xl font-semibold text-gold-accent">
              Customer Menu UI
            </div>
            <div className="text-xs text-ink-secondary mt-0.5">
              /table/tbl_8f7a92 · Mobile-First
            </div>
          </Link>
          <Link
            to="/kitchen"
            className="block rounded-2xl border border-line bg-surface-soft p-4 hover:border-line-strong transition"
          >
            <div className="font-semibold text-ink">Kitchen Display (KDS)</div>
            <div className="text-xs text-ink-muted mt-0.5">
              /kitchen · Teammate 2 placeholder
            </div>
          </Link>
          <Link
            to="/admin/dashboard"
            className="block rounded-2xl border border-line bg-surface-soft p-4 hover:border-line-strong transition"
          >
            <div className="font-semibold text-ink">Owner / Admin Panel</div>
            <div className="text-xs text-ink-muted mt-0.5">
              /admin/dashboard · Teammate 3 placeholder
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />

            {/* Teammate 1: Customer UI (pages/customer/) */}
            <Route path="/table/:token" element={<MenuPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/order/:id" element={<OrderTrackingPage />} />
            <Route path="/bill/:id" element={<BillPage />} />

            {/* Teammate 2: Kitchen Display System (pages/kitchen/) */}
            <Route
              path="/kitchen"
              element={
                <PlaceholderPage
                  title="Kitchen Display (KDS)"
                  route="/kitchen"
                  owner="Teammate 2 · Kitchen KDS"
                />
              }
            />

            {/* Teammate 3: Owner / Admin Panel (pages/admin/) */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="/admin/dashboard"
              element={
                <PlaceholderPage
                  title="Overview Dashboard"
                  route="/admin/dashboard"
                  owner="Teammate 3 · Owner Panel"
                />
              }
            />
            <Route
              path="/admin/menu"
              element={
                <PlaceholderPage
                  title="Menu & Stock Control"
                  route="/admin/menu"
                  owner="Teammate 3 · Owner Panel"
                />
              }
            />
            <Route
              path="/admin/tables"
              element={
                <PlaceholderPage
                  title="Table & QR Manager"
                  route="/admin/tables"
                  owner="Teammate 3 · Owner Panel"
                />
              }
            />
            <Route
              path="/admin/staff"
              element={
                <PlaceholderPage
                  title="Staff & Alerts Panel"
                  route="/admin/staff"
                  owner="Teammate 3 · Owner Panel"
                />
              }
            />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </ThemeProvider>
  )
}
