// Central API layer (Phase 2: mock data backed by localStorage for seamless reloads).
// Phase 3: swap the function bodies below to axios calls against
// import.meta.env.VITE_API_URL || 'http://localhost:5000/api' — UI components stay unchanged.

import {
  HALL_EVENT_TYPES,
  MOCK_CATEGORIES,
  MOCK_HALL_BOOKINGS,
  MOCK_HALLS,
  MOCK_INVENTORY,
  MOCK_MENU,
  MOCK_NOTIFICATIONS,
  MOCK_ORDERS,
  MOCK_ROLE_PERMISSIONS,
  MOCK_SALES_SERIES,
  MOCK_SETTINGS,
  MOCK_STAFF,
  MOCK_TABLES,
  MOCK_WHATSAPP_SETTINGS,
  STAFF_ROLES,
} from '../data/mockData.js'

const STORAGE_KEYS = {
  orders: 'quickserve_mock_orders_v2',
  menu: 'quickserve_mock_menu_v1',
  categories: 'quickserve_mock_categories_v1',
  tables: 'quickserve_mock_tables_v2',
  halls: 'quickserve_mock_halls_v1',
  hallBookings: 'quickserve_mock_hall_bookings_v1',
  qrMeta: 'quickserve_mock_qr_meta_v1',
  inventory: 'quickserve_mock_inventory_v1',
  staff: 'quickserve_mock_staff_v2',
  rolePermissions: 'quickserve_mock_role_perms_v1',
  notifications: 'quickserve_mock_notifications_v1',
  whatsapp: 'quickserve_mock_whatsapp_v1',
  settings: 'quickserve_mock_settings_v1',
  serviceRequests: 'quickserve_mock_service_requests_v1',
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors in mock mode
  }
}

function randomToken(prefix = 'tbl') {
  const bytes = new Uint8Array(4)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${prefix}_${hex}`
}

function getStoredMenu() {
  return readStorage(STORAGE_KEYS.menu, MOCK_MENU)
}

function getStoredCategories() {
  return readStorage(STORAGE_KEYS.categories, MOCK_CATEGORIES)
}

function getStoredTables() {
  return readStorage(STORAGE_KEYS.tables, MOCK_TABLES)
}

function getStoredOrders() {
  return readStorage(STORAGE_KEYS.orders, MOCK_ORDERS)
}

function getStoredInventory() {
  return readStorage(STORAGE_KEYS.inventory, MOCK_INVENTORY)
}

function getStoredStaff() {
  return readStorage(STORAGE_KEYS.staff, MOCK_STAFF)
}

function getStoredNotifications() {
  return readStorage(STORAGE_KEYS.notifications, MOCK_NOTIFICATIONS)
}

function getStoredQrMeta() {
  return readStorage(STORAGE_KEYS.qrMeta, {})
}

function pushNotification({ type, title, message }) {
  const current = getStoredNotifications()
  const entry = {
    _id: `ntf_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  }
  writeStorage(STORAGE_KEYS.notifications, [entry, ...current].slice(0, 60))
  return entry
}

// Flag exported so UI can optionally show subtle mock-mode helpers
export const IS_MOCK_API = true

// =====================================================================
// Existing Customer & Kitchen API Functions (kept 100% compatible)
// =====================================================================

// GET /api/tables/:token
export async function getTableByToken(token) {
  const table = getStoredTables().find((t) => t.qrToken === token)
  if (!table) {
    const error = new Error('Table not found for this QR code.')
    error.status = 404
    throw error
  }
  return { ...table }
}

// GET /api/menu
export async function getMenu() {
  const categories = getStoredCategories()
    .filter((c) => c.isActive !== false)
    .map((c) => ({ ...c }))
  const items = getStoredMenu().map((item) => ({ ...item }))
  return { categories, items }
}

// GET /api/menu (all categories including inactive — used by Admin)
export async function getAdminMenu() {
  const categories = getStoredCategories().map((c) => ({ ...c }))
  const items = getStoredMenu().map((item) => ({ ...item }))
  return { categories, items }
}

// POST /api/orders
export async function createOrder({ tableId, items, paymentMethod = 'CASH', specialInstructions = '' }) {
  const menu = getStoredMenu()
  const table = getStoredTables().find((t) => t._id === tableId || t.qrToken === tableId)

  if (!table) {
    const error = new Error('Valid table is required to place an order.')
    error.status = 400
    throw error
  }

  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('Please select at least one dish before ordering.')
    error.status = 400
    throw error
  }

  // Always compute prices & subtotals from authoritative menu records
  const snapshotItems = items.map((entry) => {
    const dbItem = menu.find((m) => m._id === entry.menuItemId)
    if (!dbItem || !dbItem.isAvailable) {
      const error = new Error(`${entry.name || 'Selected dish'} is currently unavailable.`)
      error.status = 400
      throw error
    }
    const quantity = Math.max(1, Number(entry.quantity) || 1)
    return {
      menuItemId: dbItem._id,
      name: dbItem.name,
      price: dbItem.price,
      quantity,
      subtotal: Number((dbItem.price * quantity).toFixed(2)),
    }
  })

  const totalAmount = Number(
    snapshotItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2),
  )

  const maxPrep = snapshotItems.reduce((max, entry) => {
    const dbItem = menu.find((m) => m._id === entry.menuItemId)
    return Math.max(max, dbItem?.prepTime || 15)
  }, 15)

  const orders = getStoredOrders()
  const nextNumber =
    orders.reduce((max, ord) => {
      const parsed = Number.parseInt(String(ord.orderNumber || '').replace(/\D/g, ''), 10)
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max
    }, 103) + 1

  const newOrder = {
    _id: `ord_${Date.now()}`,
    orderNumber: `#${nextNumber}`,
    tableId: table._id,
    tableNumber: table.tableNumber,
    items: snapshotItems,
    totalAmount,
    orderStatus: 'RECEIVED',
    paymentStatus: 'PENDING',
    paymentMethod,
    specialInstructions,
    estMinutes: maxPrep >= 180 ? 'Pre-order (3 hrs)' : `${maxPrep}-${maxPrep + 8}`,
    createdAt: new Date().toISOString(),
  }

  writeStorage(STORAGE_KEYS.orders, [newOrder, ...orders])
  pushNotification({
    type: 'ORDER',
    title: `New order ${newOrder.orderNumber} received`,
    message: `Table ${table.tableNumber} placed an order worth ₹${totalAmount}.`,
  })
  return { ...newOrder }
}

// GET /api/orders/:id
export async function getOrderById(id) {
  const order = getStoredOrders().find((o) => o._id === id)
  if (!order) {
    const error = new Error('Order not found.')
    error.status = 404
    throw error
  }
  return { ...order }
}

// GET /api/orders
export async function getOrders() {
  return getStoredOrders().map((o) => ({ ...o }))
}

// PATCH /api/orders/:id/status
export async function updateOrderStatus(id, orderStatus, extra = {}) {
  const orders = getStoredOrders()
  const index = orders.findIndex((o) => o._id === id)
  if (index === -1) {
    const error = new Error('Order not found.')
    error.status = 404
    throw error
  }

  const prev = orders[index]
  const estMap = {
    RECEIVED: prev.estMinutes && prev.estMinutes !== 'Ready' && prev.estMinutes !== 'Served' ? prev.estMinutes : '15-20',
    ACCEPTED: prev.estMinutes && prev.estMinutes !== 'Ready' && prev.estMinutes !== 'Served' ? prev.estMinutes : '15-20',
    PREPARING: prev.estMinutes && prev.estMinutes !== 'Ready' && prev.estMinutes !== 'Served' ? prev.estMinutes : '15-20',
    READY: 'Ready',
    SERVED: 'Served',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
  }

  const updated = {
    ...prev,
    ...extra,
    orderStatus,
    statusChangedAt: new Date().toISOString(),
    estMinutes: estMap[orderStatus] ?? prev.estMinutes,
    ...(orderStatus === 'COMPLETED' ? { paymentStatus: 'PAID' } : {}),
  }
  orders[index] = updated
  writeStorage(STORAGE_KEYS.orders, orders)

  if (orderStatus === 'READY' && prev.orderStatus !== 'READY') {
    pushNotification({
      type: 'KITCHEN',
      title: `Order ${updated.orderNumber} is Ready`,
      message: `Table ${updated.tableNumber} order is ready for pickup and serving.`,
    })
  } else if (orderStatus === 'CANCELLED' && prev.orderStatus !== 'CANCELLED') {
    pushNotification({
      type: 'ORDER',
      title: `Order ${updated.orderNumber} cancelled`,
      message: `Order for Table ${updated.tableNumber} has been marked Cancelled.`,
    })
  }

  return { ...updated }
}

// PATCH /api/orders/:id (assign kitchen staff, update notes, etc.)
export async function updateOrder(id, updates) {
  const orders = getStoredOrders()
  const index = orders.findIndex((o) => o._id === id)
  if (index === -1) {
    const error = new Error('Order not found.')
    error.status = 404
    throw error
  }
  const updated = { ...orders[index], ...updates }
  orders[index] = updated
  writeStorage(STORAGE_KEYS.orders, orders)
  return { ...updated }
}

// Mock payment preference / settlement helper
export async function updateOrderPayment(id, { paymentMethod, paymentStatus }) {
  const orders = getStoredOrders()
  const index = orders.findIndex((o) => o._id === id)
  if (index === -1) {
    const error = new Error('Order not found.')
    error.status = 404
    throw error
  }
  const updated = {
    ...orders[index],
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(paymentStatus ? { paymentStatus } : {}),
  }
  orders[index] = updated
  writeStorage(STORAGE_KEYS.orders, orders)
  return { ...updated }
}

// POST /api/service-requests
export async function sendServiceRequest({ tableId, tableNumber, type = 'CALL_WAITER' }) {
  const requests = readStorage(STORAGE_KEYS.serviceRequests, [])
  const entry = {
    _id: `req_${Date.now()}`,
    tableId,
    tableNumber,
    type,
    status: 'OPEN',
    createdAt: new Date().toISOString(),
  }
  writeStorage(STORAGE_KEYS.serviceRequests, [entry, ...requests])
  pushNotification({
    type: 'KITCHEN',
    title: `Table ${tableNumber} requested assistance`,
    message: type === 'CALL_WAITER' ? 'Waiter call triggered from QR menu.' : 'Bill request received.',
  })
  return { ...entry }
}

// =====================================================================
// Menu & Categories CRUD
// =====================================================================

// POST /api/menu
export async function createMenuItem(payload) {
  const menu = getStoredMenu()
  const categories = getStoredCategories()
  const cat = categories.find((c) => c._id === payload.categoryId) || categories.find((c) => c.name === payload.category)
  const newItem = {
    _id: `m_${Date.now()}`,
    isAvailable: true,
    image: '',
    prepTime: 15,
    dietaryType: payload.dietaryType || 'veg',
    categoryId: cat?._id || payload.categoryId || '',
    category: cat?.name || payload.category || 'Uncategorized',
    ...payload,
  }
  writeStorage(STORAGE_KEYS.menu, [newItem, ...menu])
  return { ...newItem }
}

// PATCH /api/menu/:id
export async function updateMenuItem(id, updates) {
  const menu = getStoredMenu()
  const index = menu.findIndex((m) => m._id === id)
  if (index === -1) {
    const error = new Error('Menu item not found.')
    error.status = 404
    throw error
  }
  const categories = getStoredCategories()
  let categoryName = updates.category
  if (updates.categoryId && !categoryName) {
    const cat = categories.find((c) => c._id === updates.categoryId)
    if (cat) categoryName = cat.name
  }
  const updated = {
    ...menu[index],
    ...updates,
    ...(categoryName ? { category: categoryName } : {}),
  }
  menu[index] = updated
  writeStorage(STORAGE_KEYS.menu, menu)
  return { ...updated }
}

// DELETE /api/menu/:id
export async function deleteMenuItem(id) {
  const menu = getStoredMenu()
  const next = menu.filter((m) => m._id !== id)
  writeStorage(STORAGE_KEYS.menu, next)
  return { deleted: true, id }
}

// POST /api/categories
export async function createCategory({ name, image = '', isActive = true }) {
  const categories = getStoredCategories()
  const trimmed = String(name || '').trim()
  if (!trimmed) {
    throw new Error('Category name is required.')
  }
  if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('A category with this name already exists.')
  }
  const entry = {
    _id: `cat_${Date.now()}`,
    name: trimmed,
    image,
    isActive,
  }
  writeStorage(STORAGE_KEYS.categories, [...categories, entry])
  return { ...entry }
}

// PATCH /api/categories/:id
export async function updateCategory(id, updates) {
  const categories = getStoredCategories()
  const idx = categories.findIndex((c) => c._id === id)
  if (idx === -1) throw new Error('Category not found.')
  const updated = { ...categories[idx], ...updates }
  categories[idx] = updated
  writeStorage(STORAGE_KEYS.categories, categories)
  if (updates.name) {
    const menu = getStoredMenu().map((m) =>
      m.categoryId === id ? { ...m, category: updates.name } : m,
    )
    writeStorage(STORAGE_KEYS.menu, menu)
  }
  return { ...updated }
}

// DELETE /api/categories/:id
export async function deleteCategory(id) {
  const categories = getStoredCategories().filter((c) => c._id !== id)
  writeStorage(STORAGE_KEYS.categories, categories)
  return { deleted: true, id }
}

// =====================================================================
// Inventory CRUD & Stock Tracking
// =====================================================================

export async function getInventory() {
  return getStoredInventory().map((i) => ({ ...i, history: [...(i.history || [])] }))
}

export async function createInventoryItem(payload) {
  const items = getStoredInventory()
  const entry = {
    _id: `inv_${Date.now()}`,
    name: payload.name,
    category: payload.category || 'Pantry',
    quantity: Math.max(0, Number(payload.quantity) || 0),
    unit: payload.unit || 'kg',
    minThreshold: Math.max(0, Number(payload.minThreshold) || 5),
    costPerUnit: Math.max(0, Number(payload.costPerUnit) || 0),
    supplier: payload.supplier || '',
    lastUpdated: new Date().toISOString(),
    history: [
      {
        id: `h_${Date.now()}`,
        type: 'IN',
        amount: Math.max(0, Number(payload.quantity) || 0),
        note: 'Initial stock',
        date: new Date().toISOString(),
      },
    ],
  }
  writeStorage(STORAGE_KEYS.inventory, [entry, ...items])
  return { ...entry }
}

export async function updateInventoryItem(id, updates) {
  const items = getStoredInventory()
  const idx = items.findIndex((i) => i._id === id)
  if (idx === -1) throw new Error('Ingredient not found.')
  const updated = {
    ...items[idx],
    ...updates,
    quantity: updates.quantity !== undefined ? Math.max(0, Number(updates.quantity)) : items[idx].quantity,
    minThreshold: updates.minThreshold !== undefined ? Math.max(0, Number(updates.minThreshold)) : items[idx].minThreshold,
    costPerUnit: updates.costPerUnit !== undefined ? Math.max(0, Number(updates.costPerUnit)) : items[idx].costPerUnit,
    lastUpdated: new Date().toISOString(),
  }
  items[idx] = updated
  writeStorage(STORAGE_KEYS.inventory, items)
  return { ...updated }
}

export async function adjustInventoryStock(id, { type, amount, note = '' }) {
  const items = getStoredInventory()
  const idx = items.findIndex((i) => i._id === id)
  if (idx === -1) throw new Error('Ingredient not found.')
  const qty = Number(amount)
  if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantity must be greater than 0.')

  const prev = items[idx]
  const nextQuantity = type === 'IN'
    ? Number((prev.quantity + qty).toFixed(2))
    : Math.max(0, Number((prev.quantity - qty).toFixed(2)))

  const historyEntry = {
    id: `h_${Date.now()}`,
    type,
    amount: qty,
    note: note || (type === 'IN' ? 'Stock added' : 'Stock used'),
    date: new Date().toISOString(),
  }

  const updated = {
    ...prev,
    quantity: nextQuantity,
    lastUpdated: new Date().toISOString(),
    history: [historyEntry, ...(prev.history || [])].slice(0, 30),
  }
  items[idx] = updated
  writeStorage(STORAGE_KEYS.inventory, items)

  if (nextQuantity === 0) {
    pushNotification({
      type: 'STOCK',
      title: `Out of stock: ${updated.name}`,
      message: `${updated.name} is now out of stock (0 ${updated.unit}).`,
    })
  } else if (nextQuantity <= updated.minThreshold && prev.quantity > updated.minThreshold) {
    pushNotification({
      type: 'STOCK',
      title: `Low stock: ${updated.name}`,
      message: `Only ${nextQuantity} ${updated.unit} remaining (threshold: ${updated.minThreshold} ${updated.unit}).`,
    })
  }

  return { ...updated }
}

export async function deleteInventoryItem(id) {
  const items = getStoredInventory().filter((i) => i._id !== id)
  writeStorage(STORAGE_KEYS.inventory, items)
  return { deleted: true, id }
}

// =====================================================================
// Tables CRUD
// =====================================================================

export async function getTables() {
  return getStoredTables().map((t) => ({ ...t }))
}

export async function createTable(payload) {
  const tables = getStoredTables()
  const num = Number(payload.tableNumber)
  if (!Number.isFinite(num) || num <= 0) throw new Error('Valid table number is required.')
  if (tables.some((t) => Number(t.tableNumber) === num)) {
    throw new Error(`Table ${num} already exists.`)
  }
  const entry = {
    _id: `t_${Date.now()}`,
    tableNumber: num,
    qrToken: randomToken('tbl'),
    capacity: Math.max(1, Number(payload.capacity) || 4),
    status: payload.status || 'available',
    floor: payload.floor || 'Ground Floor',
    section: payload.section || 'Main Dining',
  }
  writeStorage(STORAGE_KEYS.tables, [...tables, entry].sort((a, b) => a.tableNumber - b.tableNumber))
  return { ...entry }
}

export async function updateTable(id, updates) {
  const tables = getStoredTables()
  const idx = tables.findIndex((t) => t._id === id)
  if (idx === -1) throw new Error('Table not found.')
  if (updates.tableNumber !== undefined) {
    const num = Number(updates.tableNumber)
    if (tables.some((t) => t._id !== id && Number(t.tableNumber) === num)) {
      throw new Error(`Table ${num} already exists.`)
    }
  }
  const updated = {
    ...tables[idx],
    ...updates,
    ...(updates.tableNumber !== undefined ? { tableNumber: Number(updates.tableNumber) } : {}),
    ...(updates.capacity !== undefined ? { capacity: Math.max(1, Number(updates.capacity)) } : {}),
  }
  tables[idx] = updated
  writeStorage(STORAGE_KEYS.tables, tables.sort((a, b) => a.tableNumber - b.tableNumber))
  return { ...updated }
}

export async function deleteTable(id) {
  const tables = getStoredTables().filter((t) => t._id !== id)
  writeStorage(STORAGE_KEYS.tables, tables)
  return { deleted: true, id }
}

// =====================================================================
// Party Hall & Event Bookings CRUD
// =====================================================================

function getStoredHalls() {
  return readStorage(STORAGE_KEYS.halls, MOCK_HALLS)
}

function getStoredHallBookings() {
  return readStorage(STORAGE_KEYS.hallBookings, MOCK_HALL_BOOKINGS)
}

export async function getHallsData() {
  return {
    halls: getStoredHalls().map((h) => ({ ...h, amenities: [...(h.amenities || [])] })),
    bookings: getStoredHallBookings().map((b) => ({ ...b })),
    eventTypes: [...HALL_EVENT_TYPES],
  }
}

export async function createHall(payload) {
  const halls = getStoredHalls()
  const entry = {
    _id: `hall_${Date.now()}`,
    name: String(payload.name || '').trim(),
    capacity: Math.max(1, Number(payload.capacity) || 40),
    pricePerSlot: Math.max(0, Number(payload.pricePerSlot) || 0),
    floor: payload.floor || 'First Floor',
    description: payload.description || '',
    amenities: Array.isArray(payload.amenities) ? payload.amenities : [],
    status: payload.status || 'available',
  }
  writeStorage(STORAGE_KEYS.halls, [...halls, entry])
  return { ...entry }
}

export async function updateHall(id, updates) {
  const halls = getStoredHalls()
  const idx = halls.findIndex((h) => h._id === id)
  if (idx === -1) throw new Error('Hall not found.')
  const updated = {
    ...halls[idx],
    ...updates,
    ...(updates.capacity !== undefined ? { capacity: Math.max(1, Number(updates.capacity)) } : {}),
    ...(updates.pricePerSlot !== undefined ? { pricePerSlot: Math.max(0, Number(updates.pricePerSlot)) } : {}),
  }
  halls[idx] = updated
  writeStorage(STORAGE_KEYS.halls, halls)
  return { ...updated }
}

export async function deleteHall(id) {
  writeStorage(STORAGE_KEYS.halls, getStoredHalls().filter((h) => h._id !== id))
  return { deleted: true, id }
}

export async function createHallBooking(payload) {
  const halls = getStoredHalls()
  const hall = halls.find((h) => h._id === payload.hallId) || halls[0]
  if (!hall) throw new Error('Please add a hall first.')
  const bookings = getStoredHallBookings()
  const entry = {
    _id: `hb_${Date.now()}`,
    hallId: hall._id,
    hallName: hall.name,
    customerName: String(payload.customerName || '').trim(),
    phone: payload.phone || '',
    eventType: payload.eventType || 'Birthday Party',
    eventDate: payload.eventDate || new Date().toISOString().slice(0, 10),
    timeSlot: payload.timeSlot || 'Evening (06:00 PM – 10:00 PM)',
    guestCount: Math.max(1, Number(payload.guestCount) || 20),
    totalAmount: Math.max(0, Number(payload.totalAmount) || hall.pricePerSlot || 0),
    advancePaid: Math.max(0, Number(payload.advancePaid) || 0),
    status: payload.status || 'PENDING',
    notes: payload.notes || '',
    createdAt: new Date().toISOString(),
  }
  writeStorage(STORAGE_KEYS.hallBookings, [entry, ...bookings])
  pushNotification({
    type: 'ORDER',
    title: `Hall booking: ${entry.eventType}`,
    message: `${entry.customerName} booked ${hall.name} for ${entry.eventDate} (${entry.guestCount} guests).`,
  })
  return { ...entry }
}

export async function updateHallBooking(id, updates) {
  const bookings = getStoredHallBookings()
  const idx = bookings.findIndex((b) => b._id === id)
  if (idx === -1) throw new Error('Booking not found.')
  const halls = getStoredHalls()
  const hall = updates.hallId ? halls.find((h) => h._id === updates.hallId) : null
  const updated = {
    ...bookings[idx],
    ...updates,
    ...(hall ? { hallName: hall.name } : {}),
    ...(updates.guestCount !== undefined ? { guestCount: Math.max(1, Number(updates.guestCount)) } : {}),
    ...(updates.totalAmount !== undefined ? { totalAmount: Math.max(0, Number(updates.totalAmount)) } : {}),
    ...(updates.advancePaid !== undefined ? { advancePaid: Math.max(0, Number(updates.advancePaid)) } : {}),
  }
  bookings[idx] = updated
  writeStorage(STORAGE_KEYS.hallBookings, bookings)
  return { ...updated }
}

export async function deleteHallBooking(id) {
  writeStorage(STORAGE_KEYS.hallBookings, getStoredHallBookings().filter((b) => b._id !== id))
  return { deleted: true, id }
}

// =====================================================================
// QR Code Management (linked to live Tables)
// =====================================================================

function buildQrUrl(token) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://quickserve.app'
  return `${origin}/table/${token}`
}

export async function getQrCodes() {
  const tables = getStoredTables()
  const meta = getStoredQrMeta()

  return tables.map((t) => {
    const m = meta[t._id] || {}
    return {
      _id: `qr_${t._id}`,
      targetId: t._id,
      targetType: 'TABLE',
      label: `Table ${t.tableNumber}`,
      subLabel: `${t.floor || 'Ground Floor'} · ${t.section || 'Main Dining'} (${t.capacity} seats)`,
      qrToken: t.qrToken,
      url: buildQrUrl(t.qrToken),
      isActive: m.isActive !== false,
      updatedAt: m.updatedAt || new Date().toISOString(),
    }
  })
}

export async function toggleQrActive(targetId, isActive) {
  const meta = getStoredQrMeta()
  meta[targetId] = {
    ...(meta[targetId] || {}),
    isActive,
    updatedAt: new Date().toISOString(),
  }
  writeStorage(STORAGE_KEYS.qrMeta, meta)
  return { targetId, isActive }
}

export async function regenerateQrToken(targetId) {
  const meta = getStoredQrMeta()
  const tables = getStoredTables()
  const idx = tables.findIndex((t) => t._id === targetId)
  if (idx === -1) throw new Error('Table not found.')
  const token = randomToken('tbl')
  tables[idx] = { ...tables[idx], qrToken: token }
  writeStorage(STORAGE_KEYS.tables, tables)
  meta[targetId] = { ...(meta[targetId] || {}), updatedAt: new Date().toISOString() }
  writeStorage(STORAGE_KEYS.qrMeta, meta)
  return { targetId, qrToken: token, url: buildQrUrl(token) }
}

// =====================================================================
// Staff & Role Permissions CRUD
// =====================================================================

export async function getStaff() {
  return {
    staff: getStoredStaff().map((s) => ({ ...s })),
    roles: [...STAFF_ROLES],
    permissions: readStorage(STORAGE_KEYS.rolePermissions, MOCK_ROLE_PERMISSIONS),
  }
}

export async function createStaff(payload) {
  const staff = getStoredStaff()
  const entry = {
    _id: `st_${Date.now()}`,
    name: payload.name,
    role: payload.role || 'Waiter',
    email: payload.email || '',
    phone: payload.phone || '',
    shift: payload.shift || 'Morning (09:00 – 17:00)',
    isActive: payload.isActive !== false,
    onShift: payload.onShift !== false,
    joinedAt: payload.joinedAt || new Date().toISOString().slice(0, 10),
  }
  writeStorage(STORAGE_KEYS.staff, [entry, ...staff])
  return { ...entry }
}

export async function updateStaff(id, updates) {
  const staff = getStoredStaff()
  const idx = staff.findIndex((s) => s._id === id)
  if (idx === -1) throw new Error('Staff member not found.')
  const updated = { ...staff[idx], ...updates }
  staff[idx] = updated
  writeStorage(STORAGE_KEYS.staff, staff)
  return { ...updated }
}

export async function deleteStaff(id) {
  const staff = getStoredStaff().filter((s) => s._id !== id)
  writeStorage(STORAGE_KEYS.staff, staff)
  return { deleted: true, id }
}

export async function updateRolePermissions(role, moduleKey, allowed) {
  const perms = readStorage(STORAGE_KEYS.rolePermissions, MOCK_ROLE_PERMISSIONS)
  const next = {
    ...perms,
    [role]: {
      ...(perms[role] || {}),
      [moduleKey]: allowed,
    },
  }
  writeStorage(STORAGE_KEYS.rolePermissions, next)
  return next
}

// =====================================================================
// Dashboard & Reports Analytics (live computed from stored records)
// =====================================================================

// GET /api/admin/dashboard
export async function getDashboardStats() {
  const orders = getStoredOrders()
  const menu = getStoredMenu()
  const tables = getStoredTables()
  const inventory = getStoredInventory()
  const staff = getStoredStaff()

  const validOrders = orders.filter((o) => o.orderStatus !== 'CANCELLED')
  const activeOrders = orders.filter((o) =>
    !['SERVED', 'COMPLETED', 'CANCELLED'].includes(o.orderStatus),
  )
  const todayRevenue = validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
  const availableTables = tables.filter((t) => t.status === 'available').length
  const occupiedTables = tables.filter((t) => t.status === 'occupied').length
  const lowStockItems = inventory.filter((i) => i.quantity <= i.minThreshold)
  const staffOnShift = staff.filter((s) => s.isActive && s.onShift).length

  // Popular dishes from live orders
  const dishTotals = new Map()
  for (const ord of validOrders) {
    for (const item of ord.items || []) {
      const prev = dishTotals.get(item.name) || { name: item.name, quantity: 0, revenue: 0 }
      prev.quantity += Number(item.quantity) || 0
      prev.revenue += Number(item.subtotal) || (Number(item.price) || 0) * (Number(item.quantity) || 0)
      dishTotals.set(item.name, prev)
    }
  }
  const popularDishes = Array.from(dishTotals.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6)

  // Recent activity
  const recentActivity = [
    ...orders.slice(0, 5).map((o) => ({
      id: `act_${o._id}`,
      type: 'order',
      text: `Order ${o.orderNumber} (Table ${o.tableNumber}) is ${o.orderStatus}`,
      time: o.createdAt,
    })),
    ...lowStockItems.slice(0, 2).map((i) => ({
      id: `act_${i._id}`,
      type: 'stock',
      text: `${i.name}: ${i.quantity === 0 ? 'Out of stock' : `Low stock (${i.quantity} ${i.unit})`}`,
      time: i.lastUpdated,
    })),
  ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 6)

  return {
    liveOrdersToday: orders.length,
    totalOrdersToday: orders.length,
    activeOrders: activeOrders.length,
    todayRevenue,
    availableTables,
    occupiedTables,
    busyTables: occupiedTables,
    totalTables: tables.length,
    staffOnShift,
    totalMenuItems: menu.length,
    unavailableMenuItems: menu.filter((m) => !m.isAvailable).length,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    popularDishes,
    recentOrders: orders.slice(0, 6),
    recentActivity,
    salesSeries: MOCK_SALES_SERIES.daily.map((pt, idx) =>
      idx === MOCK_SALES_SERIES.daily.length - 1
        ? { ...pt, revenue: pt.revenue + todayRevenue, orders: pt.orders + orders.length }
        : { ...pt },
    ),
  }
}

export async function getReportsData(range = 'daily') {
  const orders = getStoredOrders().filter((o) => o.orderStatus !== 'CANCELLED')
  const menu = getStoredMenu()
  const menuMap = new Map(menu.map((m) => [m._id, m]))

  const liveRevenue = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0)
  const baseSeries = MOCK_SALES_SERIES[range] || MOCK_SALES_SERIES.daily
  const salesSeries = baseSeries.map((pt, idx) =>
    idx === baseSeries.length - 1
      ? { ...pt, revenue: pt.revenue + liveRevenue, orders: pt.orders + orders.length }
      : { ...pt },
  )

  const totalRevenue = salesSeries.reduce((s, p) => s + p.revenue, 0)
  const totalOrders = salesSeries.reduce((s, p) => s + p.orders, 0)

  // Category-wise sales from live orders + baseline distribution
  const catMap = new Map()
  for (const ord of orders) {
    for (const item of ord.items || []) {
      const cat = menuMap.get(item.menuItemId)?.category || 'Biryani & Beyond'
      const prev = catMap.get(cat) || { category: cat, revenue: 0, orders: 0 }
      prev.revenue += Number(item.subtotal) || (Number(item.price) || 0) * (Number(item.quantity) || 0)
      prev.orders += Number(item.quantity) || 0
      catMap.set(cat, prev)
    }
  }
  const categorySales = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue)

  // Table-wise sales
  const tableMap = new Map()
  for (const ord of orders) {
    const key = `Table ${ord.tableNumber}`
    const prev = tableMap.get(key) || { table: key, orders: 0, revenue: 0 }
    prev.orders += 1
    prev.revenue += Number(ord.totalAmount) || 0
    tableMap.set(key, prev)
  }
  const tableSales = Array.from(tableMap.values()).sort((a, b) => b.revenue - a.revenue)

  // Popular dishes
  const dishMap = new Map()
  for (const ord of orders) {
    for (const item of ord.items || []) {
      const prev = dishMap.get(item.name) || { name: item.name, quantity: 0, revenue: 0 }
      prev.quantity += Number(item.quantity) || 0
      prev.revenue += Number(item.subtotal) || (Number(item.price) || 0) * (Number(item.quantity) || 0)
      dishMap.set(item.name, prev)
    }
  }
  const popularDishes = Array.from(dishMap.values()).sort((a, b) => b.revenue - a.revenue)

  // Payment breakdown
  const payMap = new Map()
  for (const ord of orders) {
    const method = ord.paymentMethod || 'CASH'
    const prev = payMap.get(method) || { method, count: 0, amount: 0, paid: 0, pending: 0 }
    prev.count += 1
    prev.amount += Number(ord.totalAmount) || 0
    if (ord.paymentStatus === 'PAID') prev.paid += Number(ord.totalAmount) || 0
    else prev.pending += Number(ord.totalAmount) || 0
    payMap.set(method, prev)
  }
  const paymentReports = Array.from(payMap.values())

  return {
    range,
    totalRevenue,
    totalOrders,
    avgOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
    liveOrderRevenue: liveRevenue,
    liveOrderCount: orders.length,
    salesSeries,
    categorySales,
    tableSales,
    popularDishes,
    paymentReports,
  }
}

// =====================================================================
// Notifications & WhatsApp Settings
// =====================================================================

export async function getNotifications() {
  return {
    notifications: getStoredNotifications().map((n) => ({ ...n })),
    whatsapp: readStorage(STORAGE_KEYS.whatsapp, MOCK_WHATSAPP_SETTINGS),
  }
}

export async function markNotificationRead(id) {
  const list = getStoredNotifications().map((n) =>
    n._id === id ? { ...n, read: true } : n,
  )
  writeStorage(STORAGE_KEYS.notifications, list)
  return list
}

export async function markAllNotificationsRead() {
  const list = getStoredNotifications().map((n) => ({ ...n, read: true }))
  writeStorage(STORAGE_KEYS.notifications, list)
  return list
}

export async function deleteNotification(id) {
  const list = getStoredNotifications().filter((n) => n._id !== id)
  writeStorage(STORAGE_KEYS.notifications, list)
  return list
}

export async function updateWhatsAppSettings(updates) {
  const current = readStorage(STORAGE_KEYS.whatsapp, MOCK_WHATSAPP_SETTINGS)
  const next = { ...current, ...updates }
  writeStorage(STORAGE_KEYS.whatsapp, next)
  return next
}

// =====================================================================
// System Settings
// =====================================================================

export async function getSettings() {
  return { ...readStorage(STORAGE_KEYS.settings, MOCK_SETTINGS) }
}

export async function updateSettings(updates) {
  const current = readStorage(STORAGE_KEYS.settings, MOCK_SETTINGS)
  const next = { ...current, ...updates }
  writeStorage(STORAGE_KEYS.settings, next)
  return next
}
