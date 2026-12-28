import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import ThemeToggle from '../customer/components/ThemeToggle.jsx'

export function getHomeRouteForRole(role) {
  if (role === 'KITCHEN') return '/kitchen'
  if (role === 'ADMIN' || role === 'MANAGER') return '/admin/dashboard'
  return '/'
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (loading) {
    return (
      <div className="min-h-dvh bg-bg text-ink flex flex-col items-center justify-center p-6">
        <div className="h-10 w-10 rounded-full border border-line-strong border-t-gold animate-spin" />
        <p className="font-display mt-4 text-xl text-ink-secondary">
          Verifying staff session…
        </p>
      </div>
    )
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    const fallbackRoute = getHomeRouteForRole(user.role)

    return (
      <div className="min-h-dvh luxury-hero-glow text-ink flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-line-strong bg-surface p-8 luxury-shadow space-y-5 text-center">
          <div className="flex justify-end">
            <ThemeToggle />
          </div>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-line-strong bg-gold-soft text-gold">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold font-semibold">
              Access Restricted
            </p>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Insufficient Permissions
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Your account (<span className="font-medium text-ink">{user.email}</span>) is signed
              in as <span className="font-semibold text-gold-accent">{user.role}</span> and does
              not have access to this section.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              to={fallbackRoute}
              className="min-h-[46px] rounded-full bg-gold-btn px-5 py-2.5 text-sm font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go to My Dashboard
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout()
                navigate('/login', { replace: true })
              }}
              className="min-h-[44px] rounded-full border border-line-strong px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary hover:border-gold hover:text-ink transition inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </div>
    )
  }

  return children
}
