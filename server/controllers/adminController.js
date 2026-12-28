import mongoose from 'mongoose'
import {
  AppConfig,
  Category,
  InventoryItem,
  MenuItem,
  Notification,
  Order,
  Staff,
  Table,
} from '../models/index.js'

async function getConfigDoc() {
  let doc = await AppConfig.findOne({ key: 'default' })
  if (!doc) doc = await AppConfig.create({ key: 'default' })
  return doc
}

function buildSalesSeriesFromOrders(orders, range) {
  const buckets = new Map()
  const now = new Date()

  if (range === 'monthly') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const label = d.toLocaleString('en-IN', { month: 'short' })
      buckets.set(`${d.getFullYear()}-${d.getMonth()}`, { label, revenue: 0, orders: 0 })
    }
    for (const ord of orders) {
      const d = new Date(ord.createdAt)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      if (buckets.has(key)) {
        const b = buckets.get(key)
        b.revenue += Number(ord.totalAmount) || 0
        b.orders += 1
      }
    }
  } else if (range === 'weekly') {
    for (let i = 3; i >= 0; i--) {
      buckets.set(`w${i}`, { label: i === 0 ? 'This Week' : `${i}w ago`, revenue: 0, orders: 0 })
    }
    for (const ord of orders) {
      const ageDays = Math.floor((now.getTime() - new Date(ord.createdAt).getTime()) / 86_400_000)
      const weekIdx = Math.floor(ageDays / 7)
      if (weekIdx >= 0 && weekIdx <= 3) {
        const b = buckets.get(`w${weekIdx}`)
        b.revenue += Number(ord.totalAmount) || 0
        b.orders += 1
      }
    }
  } else {
    // daily — last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000)
      const key = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' })
      buckets.set(key, { label, revenue: 0, orders: 0 })
    }
    for (const ord of orders) {
      const key = new Date(ord.createdAt).toISOString().slice(0, 10)
      if (buckets.has(key)) {
        const b = buckets.get(key)
        b.revenue += Number(ord.totalAmount) || 0
        b.orders += 1
      }
    }
  }

  return Array.from(buckets.values())
}

// GET /api/admin/dashboard (Admin — 100% live computed from MongoDB)
export async function getDashboardStats(_req, res) {
  try {
    const [orders, menu, tables, inventory, staff] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      MenuItem.find().lean(),
      Table.find().lean(),
      InventoryItem.find().lean(),
      Staff.find().lean(),
    ])

    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= startOfToday)
    const validOrders = orders.filter((o) => o.orderStatus !== 'CANCELLED')
    const validTodayOrders = todayOrders.filter((o) => o.orderStatus !== 'CANCELLED')
    const activeOrders = orders.filter(
      (o) => !['SERVED', 'COMPLETED', 'CANCELLED'].includes(o.orderStatus),
    )

    const todayRevenue = validTodayOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0)
    const availableTables = tables.filter((t) => t.status === 'available').length
    const occupiedTables = tables.filter((t) => t.status === 'occupied').length
    const lowStockItems = inventory.filter((i) => i.quantity <= i.minThreshold)
    const staffOnShift = staff.filter((s) => s.isActive && s.onShift).length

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
    ]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 6)

    return res.status(200).json({
      liveOrdersToday: todayOrders.length,
      totalOrdersToday: todayOrders.length,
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
      salesSeries: buildSalesSeriesFromOrders(validOrders, 'daily'),
    })
  } catch (err) {
    console.error('getDashboardStats error:', err.message)
    return res.status(500).json({ message: 'Failed to load dashboard stats.' })
  }
}

// GET /api/admin/reports (Admin — 100% live computed from MongoDB)
export async function getReportsData(req, res) {
  try {
    const range = ['daily', 'weekly', 'monthly'].includes(req.query.range) ? req.query.range : 'daily'
    const [rawOrders, menu, categories] = await Promise.all([
      Order.find().lean(),
      MenuItem.find().lean(),
      Category.find().lean(),
    ])

    const orders = rawOrders.filter((o) => o.orderStatus !== 'CANCELLED')
    const catNameMap = new Map(categories.map((c) => [String(c._id), c.name]))
    const menuCatMap = new Map(
      menu.map((m) => [String(m._id), catNameMap.get(String(m.categoryId)) || 'Uncategorized']),
    )

    const salesSeries = buildSalesSeriesFromOrders(orders, range)
    const totalRevenue = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0)
    const totalOrders = orders.length

    const catMap = new Map()
    const tableMap = new Map()
    const dishMap = new Map()
    const payMap = new Map()

    for (const ord of orders) {
      const tKey = `Table ${ord.tableNumber}`
      const tPrev = tableMap.get(tKey) || { table: tKey, orders: 0, revenue: 0 }
      tPrev.orders += 1
      tPrev.revenue += Number(ord.totalAmount) || 0
      tableMap.set(tKey, tPrev)

      const method = ord.paymentMethod || 'CASH'
      const pPrev = payMap.get(method) || { method, count: 0, amount: 0, paid: 0, pending: 0 }
      pPrev.count += 1
      pPrev.amount += Number(ord.totalAmount) || 0
      if (ord.paymentStatus === 'PAID') pPrev.paid += Number(ord.totalAmount) || 0
      else pPrev.pending += Number(ord.totalAmount) || 0
      payMap.set(method, pPrev)

      for (const item of ord.items || []) {
        const lineRev = Number(item.subtotal) || (Number(item.price) || 0) * (Number(item.quantity) || 0)
        const cat = menuCatMap.get(String(item.menuItemId)) || 'Uncategorized'
        const cPrev = catMap.get(cat) || { category: cat, revenue: 0, orders: 0 }
        cPrev.revenue += lineRev
        cPrev.orders += Number(item.quantity) || 0
        catMap.set(cat, cPrev)

        const dPrev = dishMap.get(item.name) || { name: item.name, quantity: 0, revenue: 0 }
        dPrev.quantity += Number(item.quantity) || 0
        dPrev.revenue += lineRev
        dishMap.set(item.name, dPrev)
      }
    }

    return res.status(200).json({
      range,
      totalRevenue,
      totalOrders,
      avgOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      liveOrderRevenue: totalRevenue,
      liveOrderCount: totalOrders,
      salesSeries,
      categorySales: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
      tableSales: Array.from(tableMap.values()).sort((a, b) => b.revenue - a.revenue),
      popularDishes: Array.from(dishMap.values()).sort((a, b) => b.revenue - a.revenue),
      paymentReports: Array.from(payMap.values()),
    })
  } catch (err) {
    console.error('getReportsData error:', err.message)
    return res.status(500).json({ message: 'Failed to load reports.' })
  }
}

// GET /api/notifications (Admin)
export async function getNotifications(_req, res) {
  try {
    const [notifications, config] = await Promise.all([
      Notification.find().sort({ createdAt: -1 }).limit(100).lean(),
      getConfigDoc(),
    ])
    return res.status(200).json({ notifications, whatsapp: config.whatsapp })
  } catch (err) {
    console.error('getNotifications error:', err.message)
    return res.status(500).json({ message: 'Failed to load notifications.' })
  }
}

// PATCH /api/notifications/:id/read
export async function markNotificationRead(req, res) {
  try {
    const { id } = req.params
    if (mongoose.isValidObjectId(id)) {
      await Notification.findByIdAndUpdate(id, { $set: { read: true } })
    }
    const list = await Notification.find().sort({ createdAt: -1 }).limit(100).lean()
    return res.status(200).json(list)
  } catch (err) {
    console.error('markNotificationRead error:', err.message)
    return res.status(500).json({ message: 'Failed to update notification.' })
  }
}

// PATCH /api/notifications/read-all
export async function markAllNotificationsRead(_req, res) {
  try {
    await Notification.updateMany({ read: false }, { $set: { read: true } })
    const list = await Notification.find().sort({ createdAt: -1 }).limit(100).lean()
    return res.status(200).json(list)
  } catch (err) {
    console.error('markAllNotificationsRead error:', err.message)
    return res.status(500).json({ message: 'Failed to mark notifications read.' })
  }
}

// DELETE /api/notifications/:id
export async function deleteNotification(req, res) {
  try {
    const { id } = req.params
    if (mongoose.isValidObjectId(id)) {
      await Notification.findByIdAndDelete(id)
    }
    const list = await Notification.find().sort({ createdAt: -1 }).limit(100).lean()
    return res.status(200).json(list)
  } catch (err) {
    console.error('deleteNotification error:', err.message)
    return res.status(500).json({ message: 'Failed to delete notification.' })
  }
}

// PATCH /api/notifications/whatsapp
export async function updateWhatsAppSettings(req, res) {
  try {
    const config = await getConfigDoc()
    config.whatsapp = { ...(config.whatsapp?.toObject?.() || config.whatsapp), ...(req.body || {}) }
    await config.save()
    return res.status(200).json(config.whatsapp)
  } catch (err) {
    console.error('updateWhatsAppSettings error:', err.message)
    return res.status(500).json({ message: 'Failed to update WhatsApp settings.' })
  }
}

// GET /api/settings (Admin)
export async function getSettings(_req, res) {
  try {
    const config = await getConfigDoc()
    return res.status(200).json(config.settings)
  } catch (err) {
    console.error('getSettings error:', err.message)
    return res.status(500).json({ message: 'Failed to load settings.' })
  }
}

// GET /api/public/settings (Public — non-sensitive guest info for Customer UI)
export async function getPublicSettings(_req, res) {
  try {
    const config = await getConfigDoc()
    const s = config.settings || {}
    return res.status(200).json({
      hotelName: s.hotelName || 'QuickServe',
      tagline: s.tagline || 'Fine Dining · Est. 2026',
      currency: s.currency || 'INR',
      wifiName: s.wifiName || 'QuickServe_Guest',
      wifiPassword: s.wifiPassword || 'DineInLuxury2026',
      googleReviewUrl: s.googleReviewUrl || 'https://www.google.com/maps',
    })
  } catch (err) {
    console.error('getPublicSettings error:', err.message)
    return res.status(500).json({ message: 'Failed to load restaurant settings.' })
  }
}

// PATCH /api/settings (Admin)
export async function updateSettings(req, res) {
  try {
    const config = await getConfigDoc()
    config.settings = { ...(config.settings?.toObject?.() || config.settings), ...(req.body || {}) }
    await config.save()
    return res.status(200).json(config.settings)
  } catch (err) {
    console.error('updateSettings error:', err.message)
    return res.status(500).json({ message: 'Failed to update settings.' })
  }
}
