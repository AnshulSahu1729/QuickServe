import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import ThemeToggle from '../customer/components/ThemeToggle.jsx'
import { getHomeRouteForRole } from './ProtectedRoute.jsx'

export default function LoginPage() {
  const { user, loading: authLoading, login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const rawNext = searchParams.get('next') || ''
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : ''

  // Determine portal label from the requested route
  const isKitchenTarget = safeNext.startsWith('/kitchen')
  const portalLabel = isKitchenTarget
    ? 'Kitchen Operations'
    : safeNext.startsWith('/admin')
      ? 'Management Portal'
      : 'Staff Portal'

  // Redirect automatically if already signed in
  useEffect(() => {
    if (authLoading || !user) return
    const destination =
      safeNext &&
      (safeNext.startsWith('/kitchen')
        ? ['ADMIN', 'MANAGER', 'KITCHEN'].includes(user.role)
        : safeNext.startsWith('/admin')
          ? ['ADMIN', 'MANAGER'].includes(user.role)
          : false)
        ? safeNext
        : getHomeRouteForRole(user.role)
    navigate(destination, { replace: true })
  }, [authLoading, user, safeNext, navigate])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)

    try {
      const signedInUser = await login({ email: email.trim(), password })
      const roleAllowsNext =
        safeNext &&
        (safeNext.startsWith('/kitchen')
          ? ['ADMIN', 'MANAGER', 'KITCHEN'].includes(signedInUser.role)
          : safeNext.startsWith('/admin')
            ? ['ADMIN', 'MANAGER'].includes(signedInUser.role)
            : false)

      navigate(roleAllowsNext ? safeNext : getHomeRouteForRole(signedInUser.role), {
        replace: true,
      })
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-dvh luxury-hero-glow text-ink flex items-center justify-center px-4 py-16">
      {/* Top Bar (positioned absolutely so the card sits dead center of the viewport) */}
      <header className="absolute inset-x-0 top-0 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line-strong bg-surface/90 px-3.5 py-1 text-xs font-medium text-ink hover:border-gold transition luxury-shadow"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          Back to Home
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Sign-In Card — dead center */}
      <main className="w-full flex items-center justify-center">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[448px] rounded-3xl border border-line-strong bg-surface px-6 py-7 sm:px-9 sm:py-8 luxury-shadow space-y-5 animate-slide-up"
        >
          {/* Brand Crest & Heading */}
          <div className="text-center space-y-1.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-gold-soft text-gold">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-[0.65rem] uppercase tracking-[0.25em] text-gold font-semibold pt-1.5">
              QuickServe · {portalLabel}
            </p>
            <h1
              id="login-heading"
              className="font-display text-3xl sm:text-[2.35rem] font-semibold tracking-wide text-ink leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Staff Sign In
            </h1>
            <p className="text-xs text-ink-secondary">
              Use your assigned manager or kitchen credentials.
            </p>
          </div>

          {/* Ornamental divider */}
          <div className="flex items-center gap-3 text-gold/75" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line-strong to-transparent" />
            <span className="text-[0.55rem]">◆</span>
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line-strong to-transparent" />
          </div>

          {/* Error Alert */}
          {error ? (
            <div
              role="alert"
              className="rounded-xl border luxury-error-banner px-3.5 py-2.5 text-xs leading-snug"
            >
              {error}
            </div>
          ) : null}

          {/* Sign-In Form (intentionally NO register / sign-up option) */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="staff-email"
                className="block text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-secondary"
              >
                Staff Email
              </label>
              <input
                id="staff-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@quickserve.com"
                className="w-full min-h-[46px] rounded-xl border border-line-strong bg-surface-soft px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="staff-password"
                className="block text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-secondary"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="staff-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[46px] rounded-xl border border-line-strong bg-surface-soft pl-4 pr-11 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-ink-muted hover:text-ink transition cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full min-h-[48px] rounded-full bg-gold-btn px-6 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.99] transition disabled:opacity-65 flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing In…
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}
