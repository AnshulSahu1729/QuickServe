// Central API layer — connected directly to the live Express + MongoDB Atlas backend.
// Set VITE_API_URL in production (e.g., https://your-api.onrender.com/api).

import axios from 'axios'

export const IS_MOCK_API = false

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
})

function handleError(err, fallback = 'Request failed. Please try again.') {
  const message = err?.response?.data?.message || fallback
  const error = new Error(message)
  error.status = err?.response?.status
  throw error
}

// =====================================================================
// Authentication (Manager / Admin / Kitchen)
// =====================================================================

export async function loginStaff({ email, password }) {
  try {
    const { data } = await api.post('/auth/login', { email, password })
    return data.user
  } catch (err) {
    handleError(err, 'Unable to sign in. Check that the backend server is running.')
  }
}

export async function logoutStaff() {
  try {
    await api.post('/auth/logout')
  } catch {
    // Always clear local auth state on logout
  }
}

export async function getCurrentUser() {
  try {
    const { data } = await api.get('/auth/me')
    return data.user
  } catch (err) {
    if (err?.response?.status === 401) return null
    handleError(err, 'Could not verify your session.')
  }
}

export async function changeStaffPassword({ currentPassword, newPassword }) {
  try {
    const { data } = await api.post('/auth/change-password', { currentPassword, newPassword })
    return data
  } catch (err) {
    handleError(err, 'Failed to update password.')
  }
}

// =====================================================================
// Tables & QR Resolution
// =====================================================================

// POST /api/tables/scan (Public — verifies scanned QR URL/token against MongoDB)
export async function scanTableQr(qrData) {
  try {
    const { data } = await api.post('/tables/scan', { qrData })
    return data
  } catch (err) {
    handleError(err, 'Could not verify this QR code. Please try again.')
  }
}

// GET /api/tables/:token (Public)
export async function getTableByToken(token) {
  try {
    const { data } = await api.get(`/tables/${encodeURIComponent(token)}`)
    return data
  } catch (err) {
    handleError(err, 'Table not found for this QR code.')
  }
}

// GET /api/tables (Admin)
export async function getTables() {
  try {
    const { data } = await api.get('/tables')
    return data
  } catch (err) {
    handleError(err, 'Failed to load tables.')
  }
}

export async function createTable(payload) {
  try {
    const { data } = await api.post('/tables', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to create table.')
  }
}

export async function updateTable(id, updates) {
  try {
    const { data } = await api.patch(`/tables/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update table.')
  }
}

export async function deleteTable(id) {
  try {
    const { data } = await api.delete(`/tables/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete table.')
  }
}

// =====================================================================
// QR Code Management
// =====================================================================

export async function getQrCodes() {
  try {
    const { data } = await api.get('/qr-codes')
    return data
  } catch (err) {
    handleError(err, 'Failed to load QR codes.')
  }
}

export async function toggleQrActive(targetId, isActive) {
  try {
    const { data } = await api.patch(`/qr-codes/${targetId}/active`, { isActive })
    return data
  } catch (err) {
    handleError(err, 'Failed to toggle QR code status.')
  }
}

export async function regenerateQrToken(targetId) {
  try {
    const { data } = await api.post(`/qr-codes/${targetId}/regenerate`)
    return data
  } catch (err) {
    handleError(err, 'Failed to regenerate QR token.')
  }
}

// =====================================================================
// Menu & Categories
// =====================================================================

// GET /api/menu (Public)
export async function getMenu() {
  try {
    const { data } = await api.get('/menu')
    return data
  } catch (err) {
    handleError(err, 'Failed to load menu.')
  }
}

// GET /api/menu/admin (Admin)
export async function getAdminMenu() {
  try {
    const { data } = await api.get('/menu/admin')
    return data
  } catch (err) {
    handleError(err, 'Failed to load admin menu.')
  }
}

// POST /api/menu (Admin)
export async function createMenuItem(payload) {
  try {
    const { data } = await api.post('/menu', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to add menu item.')
  }
}

// PATCH /api/menu/:id (Admin)
export async function updateMenuItem(id, updates) {
  try {
    const { data } = await api.patch(`/menu/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update menu item.')
  }
}

// DELETE /api/menu/:id (Admin)
export async function deleteMenuItem(id) {
  try {
    const { data } = await api.delete(`/menu/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete menu item.')
  }
}

export async function createCategory({ name, image = '', isActive = true }) {
  try {
    const { data } = await api.post('/categories', { name, image, isActive })
    return data
  } catch (err) {
    handleError(err, 'Failed to create category.')
  }
}

export async function updateCategory(id, updates) {
  try {
    const { data } = await api.patch(`/categories/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update category.')
  }
}

export async function deleteCategory(id) {
  try {
    const { data } = await api.delete(`/categories/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete category.')
  }
}

// =====================================================================
// Orders & Service Requests
// =====================================================================

// POST /api/orders (Public — server computes authoritative prices)
export async function createOrder({ tableId, items, paymentMethod = 'CASH', specialInstructions = '' }) {
  try {
    const { data } = await api.post('/orders', {
      tableId,
      items,
      paymentMethod,
      specialInstructions,
    })
    return data
  } catch (err) {
    handleError(err, 'Could not place your order. Please try again.')
  }
}

// GET /api/orders/:id (Public)
export async function getOrderById(id) {
  try {
    const { data } = await api.get(`/orders/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Order not found.')
  }
}

// GET /api/orders (Kitchen & Admin)
export async function getOrders() {
  try {
    const { data } = await api.get('/orders')
    return data
  } catch (err) {
    handleError(err, 'Failed to load orders.')
  }
}

// PATCH /api/orders/:id/status (Kitchen & Admin)
export async function updateOrderStatus(id, orderStatus, extra = {}) {
  try {
    const { data } = await api.patch(`/orders/${id}/status`, { orderStatus, ...extra })
    return data
  } catch (err) {
    handleError(err, 'Failed to update order status.')
  }
}

// PATCH /api/orders/:id (Kitchen & Admin)
export async function updateOrder(id, updates) {
  try {
    const { data } = await api.patch(`/orders/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update order.')
  }
}

// PATCH /api/orders/:id/payment (Public)
export async function updateOrderPayment(id, { paymentMethod, paymentStatus }) {
  try {
    const { data } = await api.patch(`/orders/${id}/payment`, { paymentMethod, paymentStatus })
    return data
  } catch (err) {
    handleError(err, 'Failed to update payment status.')
  }
}

// POST /api/service-requests (Public)
export async function sendServiceRequest({ tableId, tableNumber, type = 'CALL_WAITER' }) {
  try {
    const { data } = await api.post('/service-requests', { tableId, tableNumber, type })
    return data
  } catch (err) {
    handleError(err, 'Failed to send service request.')
  }
}

// GET /api/service-requests (Kitchen & Admin)
export async function getServiceRequests() {
  try {
    const { data } = await api.get('/service-requests')
    return data
  } catch (err) {
    handleError(err, 'Failed to load service requests.')
  }
}

// PATCH /api/service-requests/:id/resolve (Kitchen & Admin)
export async function resolveServiceRequest(id) {
  try {
    const { data } = await api.patch(`/service-requests/${id}/resolve`)
    return data
  } catch (err) {
    handleError(err, 'Failed to resolve request.')
  }
}

// =====================================================================
// Inventory CRUD
// =====================================================================

export async function getInventory() {
  try {
    const { data } = await api.get('/inventory')
    return data
  } catch (err) {
    handleError(err, 'Failed to load inventory.')
  }
}

export async function createInventoryItem(payload) {
  try {
    const { data } = await api.post('/inventory', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to add inventory item.')
  }
}

export async function updateInventoryItem(id, updates) {
  try {
    const { data } = await api.patch(`/inventory/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update inventory item.')
  }
}

export async function adjustInventoryStock(id, { type, amount, note = '' }) {
  try {
    const { data } = await api.post(`/inventory/${id}/adjust`, { type, amount, note })
    return data
  } catch (err) {
    handleError(err, 'Failed to adjust inventory stock.')
  }
}

export async function deleteInventoryItem(id) {
  try {
    const { data } = await api.delete(`/inventory/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete inventory item.')
  }
}

// =====================================================================
// Party Hall & Event Bookings CRUD
// =====================================================================

export async function getHallsData() {
  try {
    const { data } = await api.get('/halls')
    return data
  } catch (err) {
    handleError(err, 'Failed to load party halls.')
  }
}

export async function createHall(payload) {
  try {
    const { data } = await api.post('/halls', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to create hall.')
  }
}

export async function updateHall(id, updates) {
  try {
    const { data } = await api.patch(`/halls/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update hall.')
  }
}

export async function deleteHall(id) {
  try {
    const { data } = await api.delete(`/halls/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete hall.')
  }
}

export async function createHallBooking(payload) {
  try {
    const { data } = await api.post('/hall-bookings', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to create hall booking.')
  }
}

export async function updateHallBooking(id, updates) {
  try {
    const { data } = await api.patch(`/hall-bookings/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update hall booking.')
  }
}

export async function deleteHallBooking(id) {
  try {
    const { data } = await api.delete(`/hall-bookings/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete hall booking.')
  }
}

// =====================================================================
// Staff & Role Permissions CRUD
// =====================================================================

export async function getStaff() {
  try {
    const { data } = await api.get('/staff')
    return data
  } catch (err) {
    handleError(err, 'Failed to load staff.')
  }
}

export async function createStaff(payload) {
  try {
    const { data } = await api.post('/staff', payload)
    return data
  } catch (err) {
    handleError(err, 'Failed to add staff member.')
  }
}

export async function updateStaff(id, updates) {
  try {
    const { data } = await api.patch(`/staff/${id}`, updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update staff member.')
  }
}

export async function deleteStaff(id) {
  try {
    const { data } = await api.delete(`/staff/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete staff member.')
  }
}

export async function updateRolePermissions(role, moduleKey, allowed) {
  try {
    const { data } = await api.patch('/staff/permissions', { role, moduleKey, allowed })
    return data
  } catch (err) {
    handleError(err, 'Failed to update role permissions.')
  }
}

// =====================================================================
// Dashboard & Reports Analytics
// =====================================================================

export async function getDashboardStats() {
  try {
    const { data } = await api.get('/admin/dashboard')
    return data
  } catch (err) {
    handleError(err, 'Failed to load dashboard stats.')
  }
}

export async function getReportsData(range = 'daily') {
  try {
    const { data } = await api.get('/admin/reports', { params: { range } })
    return data
  } catch (err) {
    handleError(err, 'Failed to load reports.')
  }
}

// =====================================================================
// Notifications & Settings
// =====================================================================

export async function getNotifications() {
  try {
    const { data } = await api.get('/notifications')
    return data
  } catch (err) {
    handleError(err, 'Failed to load notifications.')
  }
}

export async function markNotificationRead(id) {
  try {
    const { data } = await api.patch(`/notifications/${id}/read`)
    return data
  } catch (err) {
    handleError(err, 'Failed to mark notification read.')
  }
}

export async function markAllNotificationsRead() {
  try {
    const { data } = await api.patch('/notifications/read-all')
    return data
  } catch (err) {
    handleError(err, 'Failed to mark all notifications read.')
  }
}

export async function deleteNotification(id) {
  try {
    const { data } = await api.delete(`/notifications/${id}`)
    return data
  } catch (err) {
    handleError(err, 'Failed to delete notification.')
  }
}

export async function updateWhatsAppSettings(updates) {
  try {
    const { data } = await api.patch('/notifications/whatsapp', updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update WhatsApp settings.')
  }
}

export async function getSettings() {
  try {
    const { data } = await api.get('/settings')
    return data
  } catch (err) {
    handleError(err, 'Failed to load settings.')
  }
}

export async function getPublicSettings() {
  try {
    const { data } = await api.get('/public/settings')
    return data
  } catch (err) {
    handleError(err, 'Failed to load restaurant settings.')
  }
}

export async function updateSettings(updates) {
  try {
    const { data } = await api.patch('/settings', updates)
    return data
  } catch (err) {
    handleError(err, 'Failed to update settings.')
  }
}
