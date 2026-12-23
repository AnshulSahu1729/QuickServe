// Central API layer (Phase 2: mock data backed by localStorage for seamless reloads).
// Phase 3: swap the function bodies below to axios calls against
// import.meta.env.VITE_API_URL || 'http://localhost:5000/api' — UI components stay unchanged.

import {
  MOCK_CATEGORIES,
  MOCK_MENU,
  MOCK_ORDERS,
  MOCK_TABLES,
} from '../data/mockData.js'

const STORAGE_KEYS = {
  orders: 'quickserve_mock_orders_v1',
  menu: 'quickserve_mock_menu_v1',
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

function getStoredMenu() {
  return readStorage(STORAGE_KEYS.menu, MOCK_MENU)
}

function getStoredOrders() {
  return readStorage(STORAGE_KEYS.orders, MOCK_ORDERS)
}

// Flag exported so UI can optionally show subtle mock-mode helpers (e.g., status preview)
export const IS_MOCK_API = true

// GET /api/tables/:token
export async function getTableByToken(token) {
  const table = MOCK_TABLES.find((t) => t.qrToken === token)
  if (!table) {
    const error = new Error('Table not found for this QR code.')
    error.status = 404
    throw error
  }
  return { ...table }
}

// GET /api/menu
export async function getMenu() {
  const categories = MOCK_CATEGORIES.filter((c) => c.isActive).map((c) => ({ ...c }))
  const items = getStoredMenu().map((item) => ({ ...item }))
  return { categories, items }
}

// POST /api/orders
export async function createOrder({ tableId, items, paymentMethod = 'CASH' }) {
  const menu = getStoredMenu()
  const table = MOCK_TABLES.find((t) => t._id === tableId || t.qrToken === tableId)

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
    estMinutes: maxPrep >= 180 ? 'Pre-order (3 hrs)' : `${maxPrep}-${maxPrep + 8}`,
    createdAt: new Date().toISOString(),
  }

  writeStorage(STORAGE_KEYS.orders, [newOrder, ...orders])
  return { ...newOrder }
}

// GET /api/orders/:id
export async function getOrderById(id) {
  const orders = getStoredOrders()
  const order = orders.find((o) => o._id === id)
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
export async function updateOrderStatus(id, orderStatus) {
  const orders = getStoredOrders()
  const index = orders.findIndex((o) => o._id === id)
  if (index === -1) {
    const error = new Error('Order not found.')
    error.status = 404
    throw error
  }

  const estMap = {
    RECEIVED: orders[index].estMinutes || '15-20',
    PREPARING: orders[index].estMinutes && orders[index].estMinutes !== 'Ready' && orders[index].estMinutes !== 'Served'
      ? orders[index].estMinutes
      : '15-20',
    READY: 'Ready',
    SERVED: 'Served',
  }

  const updated = {
    ...orders[index],
    orderStatus,
    estMinutes: estMap[orderStatus] ?? orders[index].estMinutes,
  }
  orders[index] = updated
  writeStorage(STORAGE_KEYS.orders, orders)
  return { ...updated }
}

// Mock payment preference / settlement helper (Phase 3: wire to payment endpoint & Razorpay)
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
  return { ...entry }
}

// POST /api/menu
export async function createMenuItem(payload) {
  const menu = getStoredMenu()
  const newItem = {
    _id: `m_${Date.now()}`,
    isAvailable: true,
    image: '',
    prepTime: 15,
    ...payload,
  }
  writeStorage(STORAGE_KEYS.menu, [...menu, newItem])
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
  const updated = { ...menu[index], ...updates }
  menu[index] = updated
  writeStorage(STORAGE_KEYS.menu, menu)
  return { ...updated }
}

// GET /api/admin/dashboard
export async function getDashboardStats() {
  const orders = getStoredOrders()
  const menu = getStoredMenu()
  const activeOrders = orders.filter((o) => o.orderStatus !== 'SERVED')
  const busyTables = new Set(activeOrders.map((o) => o.tableId)).size
  return {
    liveOrdersToday: orders.length,
    activeOrders: activeOrders.length,
    busyTables,
    staffOnShift: 6,
    totalMenuItems: menu.length,
  }
}
