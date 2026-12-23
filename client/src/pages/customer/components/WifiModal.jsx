import { useEffect, useId, useRef, useState } from 'react'
import { Check, Copy, Wifi } from 'lucide-react'
import LuxuryDialog from './LuxuryDialog.jsx'
import { RESTAURANT_WIFI } from '../utils.js'

function legacyCopy(text) {
  const previousFocus = document.activeElement
  const field = Object.assign(document.createElement('textarea'), { value: text })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    previousFocus?.focus({ preventScroll: true })
  }
}

export default function WifiModal({ open, onClose }) {
  const titleId = useId()
  const timerRef = useRef(null)
  const [status, setStatus] = useState('') // '' | 'copied' | 'failed'

  useEffect(() => {
    return () => clearTimeout(timerRef.current)
  }, [])

  const handleCopy = async () => {
    clearTimeout(timerRef.current)
    let ok = false
    try {
      await navigator.clipboard.writeText(RESTAURANT_WIFI.password)
      ok = true
    } catch {
      ok = legacyCopy(RESTAURANT_WIFI.password)
    }
    setStatus(ok ? 'copied' : 'failed')
    timerRef.current = setTimeout(() => setStatus(''), 2200)
  }

  return (
    <LuxuryDialog
      open={open}
      onClose={onClose}
      titleId={titleId}
      title="Complimentary Wi-Fi"
      subtitle="Guest Lounge Access"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-soft p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-gold-soft text-gold">
            <Wifi className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.15em] text-ink-muted">Network</p>
            <p className="text-base font-medium text-ink break-words">
              {RESTAURANT_WIFI.network}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-soft p-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.15em] text-ink-muted">Password</p>
            <p className="font-mono text-base text-gold-accent break-all">
              {RESTAURANT_WIFI.password}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[38px] rounded-full border border-line-strong bg-gold-soft px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-accent hover:bg-gold-btn hover:text-gold-btn-ink transition flex items-center gap-1.5 cursor-pointer"
            >
              {status === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
            <span
              role="status"
              aria-live="polite"
              className={`text-[0.7rem] transition-opacity ${
                status ? 'opacity-100 text-gold' : 'opacity-0'
              }`}
            >
              {status === 'copied'
                ? 'Password copied'
                : status === 'failed'
                  ? 'Copy failed'
                  : ''}
            </span>
          </div>
        </div>

        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] rounded-full bg-gold-btn px-5 py-2.5 text-sm font-semibold tracking-wide text-gold-btn-ink hover:bg-gold-btn-hover transition cursor-pointer"
        >
          Done
        </button>
      </div>
    </LuxuryDialog>
  )
}
