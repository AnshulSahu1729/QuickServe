import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'

function PlaceholderPage({ title, route, owner }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
          {owner}
        </p>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600">
          Placeholder for <code className="bg-slate-100 px-1.5 py-0.5 rounded">{route}</code>
        </p>
        <Link to="/" className="inline-block text-sm font-medium text-blue-600 hover:underline">
          ← Back to QuickServe links
        </Link>
      </div>
    </div>
  )
}

function Home() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-xl border border-slate-200 p-8 shadow-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">QuickServe</h1>
          <p className="text-sm text-slate-600 mt-1">
            Smart QR Ordering System — Day 1 route placeholders
          </p>
        </div>
        <div className="grid gap-3">
          <Link
            to="/table/tbl_8f7a92"
            className="block rounded-lg border border-slate-200 p-4 hover:border-orange-400 transition"
          >
            <div className="font-semibold text-slate-900">Customer UI</div>
            <div className="text-sm text-slate-500">/table/tbl_8f7a92</div>
          </Link>
          <Link
            to="/kitchen"
            className="block rounded-lg border border-slate-200 p-4 hover:border-blue-400 transition"
          >
            <div className="font-semibold text-slate-900">Kitchen Display (KDS)</div>
            <div className="text-sm text-slate-500">/kitchen</div>
          </Link>
          <Link
            to="/admin/dashboard"
            className="block rounded-lg border border-slate-200 p-4 hover:border-emerald-400 transition"
          >
            <div className="font-semibold text-slate-900">Owner / Admin Panel</div>
            <div className="text-sm text-slate-500">/admin/dashboard</div>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Teammate 1: Customer UI (pages/customer/) */}
        <Route
          path="/table/:token"
          element={<PlaceholderPage title="Menu Page" route="/table/:token" owner="Teammate 1 · Customer UI" />}
        />
        <Route
          path="/cart"
          element={<PlaceholderPage title="Cart" route="/cart" owner="Teammate 1 · Customer UI" />}
        />
        <Route
          path="/order/:id"
          element={<PlaceholderPage title="Live Order Tracking" route="/order/:id" owner="Teammate 1 · Customer UI" />}
        />
        <Route
          path="/bill/:id"
          element={<PlaceholderPage title="Bill & Review" route="/bill/:id" owner="Teammate 1 · Customer UI" />}
        />

        {/* Teammate 2: Kitchen Display System (pages/kitchen/) */}
        <Route
          path="/kitchen"
          element={<PlaceholderPage title="Kitchen Display (KDS)" route="/kitchen" owner="Teammate 2 · Kitchen KDS" />}
        />

        {/* Teammate 3: Owner / Admin Panel (pages/admin/) */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="/admin/dashboard"
          element={<PlaceholderPage title="Overview Dashboard" route="/admin/dashboard" owner="Teammate 3 · Owner Panel" />}
        />
        <Route
          path="/admin/menu"
          element={<PlaceholderPage title="Menu & Stock Control" route="/admin/menu" owner="Teammate 3 · Owner Panel" />}
        />
        <Route
          path="/admin/tables"
          element={<PlaceholderPage title="Table & QR Manager" route="/admin/tables" owner="Teammate 3 · Owner Panel" />}
        />
        <Route
          path="/admin/staff"
          element={<PlaceholderPage title="Staff & Alerts Panel" route="/admin/staff" owner="Teammate 3 · Owner Panel" />}
        />
      </Routes>
    </BrowserRouter>
  )
}
