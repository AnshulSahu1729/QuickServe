import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ChefHat,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LockKeyhole,
  QrCode,
  ReceiptText,
  ScanLine,
  UtensilsCrossed,
} from 'lucide-react'
import ThemeToggle from './components/ThemeToggle.jsx'
import QrScannerModal from './components/QrScannerModal.jsx'
import { scanTableQr } from '../../services/api.js'

const GUEST_STEPS = [
  { icon: QrCode, title: 'Scan QR', desc: 'Scan your table code' },
  { icon: UtensilsCrossed, title: 'Browse & Order', desc: 'Add dishes & notes' },
  { icon: ReceiptText, title: 'Track & Pay', desc: 'Live status & bill' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const [scannerOpen, setScannerOpen] = useState(false)
  const [staffMenuOpen, setStaffMenuOpen] = useState(false)
  const [tableCode, setTableCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [error, setError] = useState('')
  const staffMenuRef = useRef(null)

  // Close top-right staff dropdown on outside click or Escape
  useEffect(() => {
    if (!staffMenuOpen) return
    const onPointerDown = (e) => {
      if (staffMenuRef.current && !staffMenuRef.current.contains(e.target)) {
        setStaffMenuOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setStaffMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [staffMenuOpen])

  const verifyAndOpenTable = useCallback(
    async (rawQrData) => {
      setError('')
      setSubmitting(true)
      try {
        const result = await scanTableQr(rawQrData)
        setStatusMsg(`Opening Table ${result.table.tableNumber}…`)
        setScannerOpen(false)
        navigate(result.redirectPath)
      } catch (err) {
        setStatusMsg('')
        setError(err.message || 'Could not recognize this table QR code.')
        throw err
      } finally {
        setSubmitting(false)
      }
    },
    [navigate],
  )

  const handleManualSubmit = async (event) => {
    event.preventDefault()
    if (!tableCode.trim() || submitting) return
    try {
      await verifyAndOpenTable(tableCode.trim())
    } catch {
      // Error already surfaced cleanly below the form
    }
  }

  return (
    <div className="min-h-dvh luxury-hero-glow text-ink flex flex-col">
      {/* Top Bar: Brand left, compact Staff Login & Theme Shifter top-right */}
      <header className="w-full max-w-[1220px] mx-auto px-4 sm:px-8 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 relative z-20 shrink-0">
        <div className="min-w-0">
          <p className="text-[0.58rem] sm:text-[0.62rem] uppercase tracking-[0.22em] text-gold font-semibold leading-none">
            Fine Dining
          </p>
          <span className="font-display text-[1.45rem] sm:text-[1.75rem] font-semibold tracking-wide text-ink leading-tight block">
            QuickServe
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Compact Top-Right Staff Login Dropdown */}
          <div className="relative" ref={staffMenuRef}>
            <button
              type="button"
              onClick={() => setStaffMenuOpen((prev) => !prev)}
              aria-expanded={staffMenuOpen}
              aria-haspopup="menu"
              aria-label="Staff login options"
              className="min-h-[36px] rounded-full border border-line-strong bg-surface/90 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-ink hover:border-gold transition inline-flex items-center gap-1.5 luxury-shadow cursor-pointer"
            >
              <LockKeyhole className="h-3.5 w-3.5 text-gold shrink-0" aria-hidden="true" />
              <span>
                Staff<span className="hidden sm:inline"> Login</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-ink-muted transition-transform shrink-0 ${
                  staffMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {staffMenuOpen ? (
              <div
                role="menu"
                aria-label="Staff portals"
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-line-strong bg-surface p-2 luxury-shadow animate-slide-up"
              >
                <Link
                  role="menuitem"
                  to="/login?next=/admin/dashboard"
                  onClick={() => setStaffMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-alt transition"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-gold">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-ink">Manager / Admin</div>
                    <div className="text-[0.68rem] text-ink-muted">Dashboard &amp; Menu</div>
                  </div>
                </Link>
                <Link
                  role="menuitem"
                  to="/login?next=/kitchen"
                  onClick={() => setStaffMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-alt transition"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-gold">
                    <ChefHat className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-ink">Kitchen Display</div>
                    <div className="text-[0.68rem] text-ink-muted">Live Orders Board</div>
                  </div>
                </Link>
              </div>
            ) : null}
          </div>

          <ThemeToggle />
        </div>
      </header>

      {/* Guest-First Welcome & QR Scanner Hero */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-8 pt-3 sm:pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:py-8 flex flex-col justify-center">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12">
          {/* Welcome Copy (concise on mobile so scanner sits above the fold) */}
          <div className="text-center lg:text-left space-y-2.5 sm:space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface/85 px-3 py-1 text-[0.62rem] sm:text-[0.68rem] uppercase tracking-[0.2em] text-gold font-semibold luxury-shadow">
              <ScanLine className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              Smart Table Ordering
            </div>

            <h1
              className="font-display text-[clamp(2rem,8.5vw,4rem)] font-semibold leading-[1.06] tracking-wide text-ink"
              style={{ textWrap: 'balance' }}
            >
              Scan Your Table QR to Begin Dining
            </h1>

            <p className="text-[0.84rem] sm:text-base text-ink-secondary max-w-[44ch] mx-auto lg:mx-0 leading-relaxed">
              Browse the menu, add notes for the chef, and track every course live right from
              your phone.
            </p>

            {/* Primary Scan CTA on desktop (mobile uses the prominent scanner card right below to avoid duplicate buttons) */}
            <div className="hidden lg:flex items-center justify-start pt-2">
              <button
                type="button"
                onClick={() => {
                  setError('')
                  setScannerOpen(true)
                }}
                className="min-h-[52px] rounded-full bg-gold-btn px-7 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.99] transition inline-flex items-center justify-center gap-2.5 shadow-lg cursor-pointer"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Scan QR Code
              </button>
            </div>
          </div>

          {/* Scanner Card + Manual Table Code Entry */}
          <section
            aria-label="Open your table menu"
            className="w-full max-w-[440px] mx-auto rounded-3xl border border-line-strong bg-surface p-4 sm:p-7 luxury-shadow space-y-4 sm:space-y-5"
          >
            <button
              type="button"
              onClick={() => {
                setError('')
                setScannerOpen(true)
              }}
              className="w-full rounded-2xl border border-dashed border-line-strong bg-surface-soft hover:border-gold hover:bg-gold-soft/60 active:scale-[0.99] transition px-4 py-5 sm:px-5 sm:py-7 flex flex-col items-center justify-center gap-2.5 sm:gap-3 text-center cursor-pointer group"
            >
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-line-strong bg-surface text-gold group-hover:scale-105 transition luxury-shadow">
                <ScanLine className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-semibold text-ink leading-tight">
                  Scan Table QR Code
                </p>
                <p className="text-[0.74rem] sm:text-xs text-ink-muted mt-0.5">
                  Open camera or upload a QR image
                </p>
              </div>
              <span className="mt-0.5 inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-gold-btn px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-btn-ink shadow-md lg:hidden">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Open Scanner
              </span>
            </button>

            <div className="flex items-center gap-2.5 text-gold/70" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line-strong to-transparent" />
              <span className="text-[0.62rem] uppercase tracking-[0.18em] text-ink-muted font-medium whitespace-nowrap">
                Or enter table code
              </span>
              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line-strong to-transparent" />
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-2">
              <label htmlFor="manual-table-code" className="sr-only">
                Table QR code or token
              </label>
              <div className="flex items-stretch gap-2">
                <input
                  id="manual-table-code"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  value={tableCode}
                  onChange={(e) => {
                    setTableCode(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="e.g. tbl_8f7a92"
                  className="flex-1 min-w-0 min-h-[46px] rounded-xl border border-line-strong bg-surface-soft px-3.5 py-2 text-base sm:text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 transition"
                />
                <button
                  type="submit"
                  disabled={submitting || !tableCode.trim()}
                  className="min-h-[46px] shrink-0 rounded-xl bg-gold-btn px-4 sm:px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-btn-ink hover:bg-gold-btn-hover transition disabled:opacity-55 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      Open
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {statusMsg ? (
              <p role="status" className="text-center text-xs font-medium text-ready-ink">
                {statusMsg}
              </p>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-xl border luxury-error-banner px-3.5 py-2.5 text-xs leading-snug text-center"
              >
                {error}
              </div>
            ) : null}
          </section>
        </div>

        {/* 3-Step Guest Experience Strip (compact grid on mobile & desktop) */}
        <section
          aria-label="How ordering works"
          className="mt-5 sm:mt-8 lg:mt-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3"
        >
          {GUEST_STEPS.map((step, idx) => {
            const Icon = step.icon
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-line bg-surface/85 px-3.5 py-3 flex items-center gap-3 luxury-shadow"
              >
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-gold-soft text-gold">
                  <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink leading-snug">
                    <span className="text-gold mr-1.5 tabular-nums">{idx + 1}.</span>
                    {step.title}
                  </p>
                  <p className="text-[0.72rem] text-ink-muted leading-snug">{step.desc}</p>
                </div>
              </div>
            )
          })}
        </section>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={verifyAndOpenTable}
      />
    </div>
  )
}
