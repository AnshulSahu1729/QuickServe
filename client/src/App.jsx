import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import ThemeToggle from './pages/customer/components/ThemeToggle.jsx'
import HomePage from './pages/customer/HomePage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import ProtectedRoute from './pages/auth/ProtectedRoute.jsx'
import MenuPage from './pages/customer/MenuPage.jsx'
import CartPage from './pages/customer/CartPage.jsx'
import OrderTrackingPage from './pages/customer/OrderTrackingPage.jsx'
import BillPage from './pages/customer/BillPage.jsx'
import KitchenPage from './pages/kitchen/KitchenPage.jsx'
import AdminDashboardPage from './pages/admin/DashboardPage.jsx'
import AdminOrdersPage from './pages/admin/OrdersPage.jsx'
import AdminMenuPage from './pages/admin/MenuPage.jsx'
import AdminInventoryPage from './pages/admin/InventoryPage.jsx'
import AdminTablesPage from './pages/admin/TablesPage.jsx'
import AdminHallsPage from './pages/admin/HallsPage.jsx'
import AdminQrCodesPage from './pages/admin/QrCodesPage.jsx'
import AdminStaffPage from './pages/admin/StaffPage.jsx'
import AdminReportsPage from './pages/admin/ReportsPage.jsx'
import AdminNotificationsPage from './pages/admin/NotificationsPage.jsx'
import AdminSettingsPage from './pages/admin/SettingsPage.jsx'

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

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Teammate 1: Customer UI (pages/customer/) — public, no login */}
              <Route path="/table/:token" element={<MenuPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/order/:id" element={<OrderTrackingPage />} />
              <Route path="/bill/:id" element={<BillPage />} />

              {/* Teammate 2: Kitchen Display System (protected: KITCHEN, MANAGER, ADMIN) */}
              <Route
                path="/kitchen"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'KITCHEN']}>
                    <KitchenPage />
                  </ProtectedRoute>
                }
              />

              {/* Teammate 3: Owner / Admin Panel (protected: MANAGER, ADMIN) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <Navigate to="/admin/dashboard" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminOrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/menu"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminMenuPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/inventory"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminInventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tables"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminTablesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/halls"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminHallsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/qr-codes"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminQrCodesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/staff"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminStaffPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminNotificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                    <AdminSettingsPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
