import { useCallback, useEffect, useRef } from 'react'
import { Check, LayoutGrid, X } from 'lucide-react'

// Swipeable top-layer sliding category sidebar built on native <dialog> + CSS scroll snap
export default function CategoryDrawer({
  drawerId,
  open,
  onClose,
  topOffset = 68,
  categories,
  categoryCounts,
  totalCount,
  activeCategory,
  onSelectCategory,
}) {
  const drawerRef = useRef(null)
  const scrollerRef = useRef(null)
  const sheetRef = useRef(null)
  const isClosingRef = useRef(false)
  const hasEnteredRef = useRef(false)
  const readyToObserveRef = useRef(false)

  const slideClose = useCallback(() => {
    const drawer = drawerRef.current
    const scroller = scrollerRef.current
    if (!drawer?.open || !scroller) return
    isClosingRef.current = true
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' })
  }, [])

  // Open / close synced with parent boolean state
  useEffect(() => {
    const drawer = drawerRef.current
    const scroller = scrollerRef.current
    if (!drawer || !scroller) return

    let cancelled = false

    async function show() {
      isClosingRef.current = false
      hasEnteredRef.current = false
      readyToObserveRef.current = false
      if (!drawer.open) {
        drawer.showModal()
      }
      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' })
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        )
      }
      if (!cancelled) {
        readyToObserveRef.current = true
        scroller.scrollTo({ left: 0, behavior: 'auto' })
      }
    }

    if (open) {
      show()
    } else if (drawer.open) {
      slideClose()
    }

    return () => {
      cancelled = true
    }
  }, [open, slideClose])

  // Observe sheet visibility to finalize closing once slide-out finishes
  useEffect(() => {
    const drawer = drawerRef.current
    const sheet = sheetRef.current
    if (!drawer || !sheet) return

    const visibleThreshold = 1 / Math.max(window.innerWidth, 1)
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        if (!entry) return
        if (readyToObserveRef.current && entry.intersectionRatio >= 0.05) {
          hasEnteredRef.current = true
        } else if (drawer.open && hasEnteredRef.current && entry.intersectionRatio < visibleThreshold) {
          drawer.close()
          isClosingRef.current = false
          hasEnteredRef.current = false
          readyToObserveRef.current = false
          onClose?.()
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.05, 1] },
    )
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [onClose])

  // JS backdrop fade fallback when animation-timeline: scroll() is unsupported
  useEffect(() => {
    const drawer = drawerRef.current
    const scroller = scrollerRef.current
    const sheet = sheetRef.current
    if (!drawer || !scroller || !sheet) return
    if (CSS.supports('animation-timeline: scroll()')) return

    const onScroll = () => {
      const width = sheet.offsetWidth || 1
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width))
      drawer.style.setProperty('--drawer-backdrop', String(ratio))
    }

    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  // Handle Escape key gracefully with slide-out animation
  useEffect(() => {
    const drawer = drawerRef.current
    if (!drawer) return

    const handleCancel = (event) => {
      if (event.cancelable) {
        event.preventDefault()
        slideClose()
      }
    }

    const handleClose = () => {
      if (!isClosingRef.current) {
        onClose?.()
      }
    }

    drawer.addEventListener('cancel', handleCancel)
    drawer.addEventListener('close', handleClose)
    return () => {
      drawer.removeEventListener('cancel', handleCancel)
      drawer.removeEventListener('close', handleClose)
    }
  }, [slideClose, onClose])

  const handleBackdropClick = (event) => {
    if (sheetRef.current && !sheetRef.current.contains(event.target)) {
      slideClose()
    }
  }

  const handlePick = (catId) => {
    onSelectCategory(catId)
    slideClose()
  }

  return (
    <dialog
      ref={drawerRef}
      id={drawerId}
      aria-label="Browse menu categories"
      className="qs-drawer"
      style={{ '--drawer-top': `${topOffset}px` }}
      onClick={handleBackdropClick}
    >
      <div ref={scrollerRef} className="qs-drawer-scroller">
        <nav ref={sheetRef} className="qs-drawer-sheet" aria-label="Menu courses">
          {/* Drawer Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line-strong luxury-header-blur backdrop-blur-md px-5 py-4">
            <div className="min-w-0">
              <p className="text-[0.62rem] uppercase tracking-[0.24em] text-gold font-semibold">
                {categories.length} Courses · {totalCount} Dishes
              </p>
              <h2 className="font-display text-2xl font-semibold text-ink leading-tight">
                Menu Categories
              </h2>
            </div>

            <button
              type="button"
              autoFocus
              onClick={slideClose}
              aria-label="Close categories sidebar"
              className="min-h-[38px] min-w-[38px] shrink-0 rounded-full border border-line-strong bg-surface text-ink-secondary hover:border-gold hover:text-ink flex items-center justify-center transition cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Category List */}
          <div className="p-3 space-y-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              aria-current={activeCategory === 'ALL' ? 'true' : undefined}
              onClick={() => handlePick('ALL')}
              className={`w-full min-h-[48px] rounded-xl px-3.5 py-2.5 text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                activeCategory === 'ALL'
                  ? 'bg-gold-btn text-gold-btn-ink font-semibold shadow-sm'
                  : 'text-ink hover:bg-surface-alt'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-display text-lg leading-tight truncate">
                  All Courses
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0 text-xs tabular-nums opacity-85">
                {totalCount}
                {activeCategory === 'ALL' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : null}
              </span>
            </button>

            <div className="my-2 border-t border-line" aria-hidden="true" />

            <ul className="space-y-1">
              {categories.map((cat) => {
                const selected = activeCategory === cat._id
                const count = categoryCounts.get(cat._id) || 0
                return (
                  <li key={cat._id}>
                    <button
                      type="button"
                      aria-current={selected ? 'true' : undefined}
                      onClick={() => handlePick(cat._id)}
                      className={`w-full min-h-[46px] rounded-xl px-3.5 py-2 text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                        selected
                          ? 'border-l-[3px] border-gold bg-gold-soft text-gold-accent font-semibold'
                          : 'border-l-[3px] border-transparent text-ink hover:bg-surface-alt'
                      }`}
                    >
                      <span className="font-display text-[1.15rem] leading-snug">
                        {cat.name}
                      </span>
                      <span className="flex items-center gap-2 shrink-0 text-xs tabular-nums text-ink-muted">
                        {count}
                        {selected ? (
                          <Check className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </nav>
      </div>
    </dialog>
  )
}
