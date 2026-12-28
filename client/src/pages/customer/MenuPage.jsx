import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  BellRing,
  Check,
  ChevronRight,
  Clock,
  LayoutGrid,
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react'
import {
  getMenu,
  getOrderById,
  getTableByToken,
  sendServiceRequest,
} from '../../services/api.js'
import { ensureSocketConnected } from '../../services/socket.js'
import { useCart } from '../../context/CartContext.jsx'
import CustomerShell from './components/CustomerShell.jsx'
import DietaryMark from './components/DietaryMark.jsx'
import WifiModal from './components/WifiModal.jsx'
import ToastNotification from './components/ToastNotification.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import CategoryDrawer from './components/CategoryDrawer.jsx'
import { formatPrice, getDietaryType } from './utils.js'

export default function MenuPage() {
  const { token } = useParams()
  const {
    table,
    setActiveTable,
    addItem,
    updateQuantity,
    getItemQuantity,
    totalItems,
    subtotal,
    activeOrderIds,
    latestOrderId,
    clearSessionOrders,
  } = useCart()

  const [categories, setCategories] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [wifiOpen, setWifiOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTop, setDrawerTop] = useState(68)
  const [callingWaiter, setCallingWaiter] = useState(false)
  const [toast, setToast] = useState('')

  const toastTimerRef = useRef(null)
  const menuTopRef = useRef(null)
  const categoryBarRef = useRef(null)
  const drawerId = 'customer-category-drawer'

  const showToast = (msg) => {
    clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(''), 3400)
  }

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current)
  }, [])

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [tableData, menuData] = await Promise.all([
          getTableByToken(token),
          getMenu(),
        ])
        if (!active) return
        setActiveTable(tableData)
        setCategories(menuData.categories || [])
        setMenuItems(menuData.items || [])
      } catch (err) {
        if (!active) return
        setError(err.message || 'Unable to load the menu right now.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [token, setActiveTable])

  // Live Socket.IO: join table room & refresh menu immediately on stock/price edits
  useEffect(() => {
    const s = ensureSocketConnected()
    const tableId = table?._id
    const join = () => {
      if (tableId) s.emit('join-table', tableId)
    }
    const onMenuUpdated = () => {
      getMenu()
        .then((menuData) => {
          setCategories(menuData.categories || [])
          setMenuItems(menuData.items || [])
        })
        .catch(() => {})
    }
    join()
    s.on('connect', join)
    s.on('menu-updated', onMenuUpdated)
    return () => {
      s.off('connect', join)
      s.off('menu-updated', onMenuUpdated)
    }
  }, [table?._id])

  // Ensure stale already-paid orders never linger in the customer session ribbon
  useEffect(() => {
    if (!latestOrderId) return
    let active = true
    getOrderById(latestOrderId)
      .then((ord) => {
        if (active && ord.paymentStatus === 'PAID') {
          clearSessionOrders()
        }
      })
      .catch(() => {
        if (active) clearSessionOrders()
      })
    return () => {
      active = false
    }
  }, [latestOrderId, clearSessionOrders])

  const categoryMap = useMemo(() => {
    const map = new Map()
    for (const c of categories) {
      map.set(c._id, c.name)
    }
    return map
  }, [categories])

  const categoryCounts = useMemo(() => {
    const counts = new Map()
    for (const item of menuItems) {
      counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1)
    }
    return counts
  }, [menuItems])

  const groupedSections = useMemo(() => {
    const itemsWithCategory = menuItems.map((item) => ({
      ...item,
      category: item.category || categoryMap.get(item.categoryId) || 'Specials',
    }))

    const targetCategories =
      activeCategory === 'ALL'
        ? categories
        : categories.filter((c) => c._id === activeCategory)

    return targetCategories
      .map((cat) => ({
        ...cat,
        items: itemsWithCategory.filter(
          (item) => item.categoryId === cat._id || item.category === cat.name,
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [categories, menuItems, categoryMap, activeCategory])

  const activeCategoryLabel =
    activeCategory === 'ALL'
      ? 'All Courses'
      : categoryMap.get(activeCategory) || 'All Courses'

  const visibleCount =
    activeCategory === 'ALL'
      ? menuItems.length
      : categoryCounts.get(activeCategory) || 0

  const openCategoryDrawer = () => {
    const barRect = categoryBarRef.current?.getBoundingClientRect()
    if (barRect) {
      // Anchor sliding sidebar at the top of the Categories bar so it covers the pill box during the slide
      const nextTop = Math.max(
        0,
        Math.min(Math.round(barRect.top), Math.round(window.innerHeight * 0.36)),
      )
      setDrawerTop(nextTop)
    }
    setDrawerOpen(true)
  }

  const handleCategorySelect = (catId) => {
    setActiveCategory(catId)
    menuTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleCallWaiter = async () => {
    if (callingWaiter || !table) return
    setCallingWaiter(true)
    try {
      await sendServiceRequest({
        tableId: table._id,
        tableNumber: table.tableNumber,
        type: 'CALL_WAITER',
      })
      showToast(`Waiter notified for Table ${table.tableNumber}!`)
    } catch {
      showToast('Could not reach staff right now. Please try again.')
    } finally {
      setCallingWaiter(false)
    }
  }

  return (
    <CustomerShell>
      <ToastNotification message={toast} onDismiss={() => setToast('')} />

      {/* Luxury Restaurant Masthead */}
      <header className="luxury-hero-glow border-b border-line px-5 lg:px-10 pt-5 lg:pt-7 pb-5 lg:pb-6 lg:rounded-t-3xl">
        {/* Desktop layout: single refined row; Mobile layout: stacked utility + brand + services */}
        <div className="flex items-center justify-between gap-2 mb-3 lg:mb-4">
          <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold font-medium">
            Fine Dining · Est. 2026
          </p>

          <div className="flex items-center gap-2.5">
            {totalItems > 0 ? (
              <Link
                to="/cart"
                className="hidden lg:inline-flex min-h-[38px] items-center gap-2 rounded-full bg-gold-btn px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-btn-ink hover:bg-gold-btn-hover transition luxury-shadow"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                Cart · {totalItems} ({formatPrice(subtotal)})
              </Link>
            ) : null}
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-[clamp(2.15rem,5vw,3.15rem)] font-semibold leading-[1.04] tracking-wide text-ink">
                QuickServe
              </h1>
              <p className="hidden lg:block mt-1 font-display italic text-base tracking-wide text-ink-secondary">
                Curated Table Menu · Freshly prepared to order
              </p>
            </div>

            {table ? (
              <div className="lg:hidden shrink-0 rounded-full border border-line-strong bg-surface/90 px-3.5 py-1.5 text-center luxury-shadow">
                <span className="text-[0.62rem] uppercase tracking-[0.22em] text-gold block leading-none font-semibold">
                  Table
                </span>
                <span className="font-display text-xl font-semibold text-ink leading-tight tabular-nums">
                  {table.tableNumber}
                </span>
              </div>
            ) : null}
          </div>

          {/* Services + Desktop Table Badge */}
          <div className="flex flex-col sm:flex-row lg:items-center gap-2.5">
            <div className="grid grid-cols-2 sm:flex gap-2.5">
              <button
                type="button"
                onClick={handleCallWaiter}
                disabled={callingWaiter || !table}
                className="min-h-[42px] rounded-full border border-line-strong bg-surface/85 px-4 py-2 text-xs font-medium tracking-wide text-ink hover:border-gold hover:bg-surface transition flex items-center justify-center gap-2 disabled:opacity-50 luxury-shadow cursor-pointer"
              >
                <BellRing className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                {callingWaiter ? 'Notifying…' : 'Call Waiter'}
              </button>
              <button
                type="button"
                onClick={() => setWifiOpen(true)}
                className="min-h-[42px] rounded-full border border-line-strong bg-surface/85 px-4 py-2 text-xs font-medium tracking-wide text-ink hover:border-gold hover:bg-surface transition flex items-center justify-center gap-2 luxury-shadow cursor-pointer"
              >
                <Wifi className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                Free Wi-Fi
              </button>
            </div>

            {table ? (
              <div className="hidden lg:flex items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-1.5 luxury-shadow">
                <span className="text-[0.65rem] uppercase tracking-[0.2em] text-gold font-semibold">
                  Table
                </span>
                <span className="font-display text-2xl font-semibold text-ink leading-none tabular-nums">
                  {table.tableNumber}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Ornamental hairline (mobile/tablet) */}
        <div className="lg:hidden mt-4 flex items-center gap-3 text-gold/70" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line-strong to-line" />
          <span className="text-[0.6rem]">◆</span>
          <span className="text-[0.78rem] font-display italic tracking-wider text-ink-secondary">
            Curated Table Menu
          </span>
          <span className="text-[0.6rem]">◆</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-line-strong to-line" />
        </div>

        {/* Active Order Quick Ribbon */}
        {latestOrderId ? (
          <Link
            to={`/order/${latestOrderId}`}
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-line-strong bg-gold-soft px-4 py-2.5 text-xs font-medium text-gold-accent hover:opacity-90 transition"
          >
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-gold animate-soft-pulse" aria-hidden="true" />
              {activeOrderIds.length > 1
                ? `${activeOrderIds.length} active orders in progress — view each order status`
                : 'Active order in progress — view live kitchen status'}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
            <div className="h-11 w-11 rounded-full border border-line-strong border-t-gold animate-spin" />
            <p className="font-display mt-4 text-xl text-ink-secondary tracking-wide">
              Preparing the Menu…
            </p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center space-y-4">
            <UtensilsCrossed className="h-10 w-10 text-gold/80" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink">Table Not Recognized</h2>
            <p className="text-sm text-ink-muted max-w-[30ch]">{error}</p>
            <Link
              to="/table/tbl_8f7a92"
              className="min-h-[44px] inline-flex items-center rounded-full bg-gold-btn px-6 py-2.5 text-sm font-semibold text-gold-btn-ink hover:bg-gold-btn-hover transition"
            >
              Open Table 5 Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile / Tablet Compact Sticky Category Bar (opens sliding sidebar below this button) */}
            <div
              ref={categoryBarRef}
              className="lg:hidden sticky top-0 z-20 border-b border-line luxury-header-blur backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={openCategoryDrawer}
                aria-expanded={drawerOpen}
                aria-controls={drawerId}
                className="min-h-[40px] rounded-full bg-gold-btn px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold-btn-ink hover:bg-gold-btn-hover active:scale-[0.98] transition inline-flex items-center gap-2 shrink-0 cursor-pointer luxury-shadow"
              >
                <Menu className="h-3.5 w-3.5" aria-hidden="true" />
                Categories
              </button>

              <div className="min-w-0 flex items-center justify-end gap-2">
                <div className="min-w-0 text-right">
                  <p className="font-display text-base font-semibold text-ink leading-tight truncate">
                    {activeCategoryLabel}
                  </p>
                  <p className="text-[0.66rem] text-ink-muted tabular-nums leading-tight">
                    {visibleCount} {visibleCount === 1 ? 'dish' : 'dishes'}
                  </p>
                </div>

                {activeCategory !== 'ALL' ? (
                  <button
                    type="button"
                    onClick={() => handleCategorySelect('ALL')}
                    aria-label="Show all courses"
                    className="min-h-[30px] min-w-[30px] shrink-0 rounded-full border border-line-strong bg-surface text-ink-secondary hover:border-gold hover:text-ink flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Responsive Body: single column on mobile, sticky left category rail + 2-col dish grid on desktop */}
            <div
              ref={menuTopRef}
              className={`scroll-mt-4 lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8 px-4 lg:px-10 pt-5 lg:pt-8 ${
                totalItems > 0 ? 'pb-32' : 'pb-14'
              }`}
            >
              {/* Desktop Always-Visible Sticky Category Sidebar */}
              <aside
                aria-label="Menu categories"
                className="hidden lg:block"
              >
                <div className="sticky top-6 rounded-2xl border border-line bg-surface p-3.5 luxury-shadow max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
                  <div className="px-2.5 pb-3 mb-2 border-b border-line">
                    <p className="text-[0.62rem] uppercase tracking-[0.24em] text-gold font-semibold">
                      {categories.length} Courses · {menuItems.length} Dishes
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-ink leading-tight mt-0.5">
                      Menu Categories
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-current={activeCategory === 'ALL' ? 'true' : undefined}
                    onClick={() => handleCategorySelect('ALL')}
                    className={`w-full min-h-[42px] rounded-xl px-3 py-2 text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      activeCategory === 'ALL'
                        ? 'bg-gold-btn text-gold-btn-ink font-semibold shadow-sm'
                        : 'text-ink hover:bg-surface-alt'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="font-display text-base leading-tight truncate">
                        All Courses
                      </span>
                    </span>
                    <span className="text-xs tabular-nums opacity-85 shrink-0">
                      {menuItems.length}
                    </span>
                  </button>

                  <div className="my-2 border-t border-line" aria-hidden="true" />

                  <ul className="space-y-0.5">
                    {categories.map((cat) => {
                      const selected = activeCategory === cat._id
                      const count = categoryCounts.get(cat._id) || 0
                      return (
                        <li key={cat._id}>
                          <button
                            type="button"
                            aria-current={selected ? 'true' : undefined}
                            onClick={() => handleCategorySelect(cat._id)}
                            className={`w-full min-h-[40px] rounded-lg px-3 py-1.5 text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                              selected
                                ? 'border-l-[3px] border-gold bg-gold-soft text-gold-accent font-semibold'
                                : 'border-l-[3px] border-transparent text-ink hover:bg-surface-alt'
                            }`}
                          >
                            <span className="font-display text-[1.06rem] leading-snug">
                              {cat.name}
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0 text-xs tabular-nums text-ink-muted">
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
              </aside>

              {/* Menu Sections */}
              <div className="space-y-9 min-w-0">
                {groupedSections.map((section) => (
                  <section key={section._id} aria-labelledby={`cat-${section._id}`}>
                    <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-line-strong pb-2">
                      <h2
                        id={`cat-${section._id}`}
                        className="font-display text-[1.7rem] lg:text-[2rem] font-semibold tracking-wide text-gold-accent leading-tight"
                        style={{ textWrap: 'balance' }}
                      >
                        {section.name}
                      </h2>
                      <span className="shrink-0 text-[0.7rem] uppercase tracking-[0.18em] text-ink-muted">
                        {section.items.length} {section.items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {section.items.map((item) => {
                        const qty = getItemQuantity(item._id)
                        const dietary = getDietaryType(item)
                        const unavailable = item.isAvailable === false

                        return (
                          <article
                            key={item._id}
                            className={`group rounded-2xl border p-4 lg:p-5 transition luxury-shadow flex flex-col justify-between ${
                              unavailable
                                ? 'border-line bg-surface-soft/60 opacity-60'
                                : qty > 0
                                  ? 'border-line-strong bg-surface-alt'
                                  : 'border-line bg-surface hover:border-line-strong'
                            }`}
                          >
                            <div className="flex items-start gap-3.5">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  loading="lazy"
                                  className="h-20 w-20 shrink-0 rounded-xl object-cover border border-line"
                                />
                              ) : null}

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <DietaryMark type={dietary} />
                                  {item.prepTime ? (
                                    <span className="inline-flex items-center gap-1 text-[0.68rem] text-ink-muted">
                                      <Clock className="h-3 w-3 text-gold" aria-hidden="true" />
                                      {item.prepTime >= 180
                                        ? 'Pre-order (3 hrs)'
                                        : `${item.prepTime} min`}
                                    </span>
                                  ) : null}
                                </div>

                                <h3 className="font-display mt-1.5 text-[1.32rem] font-semibold leading-snug text-ink">
                                  {item.name}
                                </h3>

                                {item.description ? (
                                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                                    {item.description}
                                  </p>
                                ) : null}
                              </div>
                            </div>

                            <div className="mt-4 pt-2 border-t border-line/60 flex items-center justify-between gap-3">
                              <span className="text-base font-semibold text-gold-accent tabular-nums">
                                {formatPrice(item.price)}
                              </span>

                              {unavailable ? (
                                <span className="rounded-full border border-line px-3 py-1 text-[0.7rem] uppercase tracking-wider text-ink-muted">
                                  Sold Out
                                </span>
                              ) : qty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => addItem(item)}
                                  aria-label={`Add ${item.name} to order`}
                                  className="min-h-[38px] rounded-full border border-line-strong bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold-accent hover:bg-gold-btn hover:text-gold-btn-ink active:scale-[0.98] transition inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  Add
                                </button>
                              ) : (
                                <div
                                  className="inline-flex items-center rounded-full bg-gold-btn text-gold-btn-ink shadow-md"
                                  aria-label={`Quantity controls for ${item.name}`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(item._id, qty - 1)}
                                    aria-label={`Decrease quantity of ${item.name}`}
                                    className="min-h-[38px] min-w-[38px] rounded-l-full flex items-center justify-center hover:bg-gold-btn-hover transition cursor-pointer"
                                  >
                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <span
                                    className="min-w-[26px] text-center text-sm font-bold tabular-nums"
                                    aria-live="polite"
                                  >
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(item._id, qty + 1)}
                                    aria-label={`Increase quantity of ${item.name}`}
                                    className="min-h-[38px] min-w-[38px] rounded-r-full flex items-center justify-center hover:bg-gold-btn-hover transition cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Sticky Floating Bottom Checkout Bar */}
      {totalItems > 0 && !loading && !error ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-5 pointer-events-none">
          <Link
            to="/cart"
            className="pointer-events-auto luxury-checkout-bar w-full max-w-[456px] lg:max-w-[560px] rounded-2xl border border-line-strong px-5 py-3.5 shadow-2xl flex items-center justify-between gap-3 animate-slide-up active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-current/12">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-checkout-muted">
                  {totalItems} {totalItems === 1 ? 'Dish' : 'Dishes'} Selected
                </p>
                <p className="font-display text-xl font-bold leading-tight tabular-nums">
                  {formatPrice(subtotal)}
                </p>
              </div>
            </div>

            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-checkout-pill px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-checkout-pill-ink">
              Checkout
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      ) : null}

      <CategoryDrawer
        drawerId={drawerId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        topOffset={drawerTop}
        categories={categories}
        categoryCounts={categoryCounts}
        totalCount={menuItems.length}
        activeCategory={activeCategory}
        onSelectCategory={handleCategorySelect}
      />

      <WifiModal open={wifiOpen} onClose={() => setWifiOpen(false)} />
    </CustomerShell>
  )
}
