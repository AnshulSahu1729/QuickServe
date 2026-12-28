import mongoose from 'mongoose'
import { AppConfig, MenuItem, Notification, Order, Table } from '../models/index.js'
import {
  emitNewOrder,
  emitNotification,
  emitOrderStatusUpdated,
} from '../sockets/orderSocket.js'

async function getNextOrderNumber() {
  const latest = await Order.findOne({}, { orderNumber: 1 }).sort({ createdAt: -1 }).lean()
  const lastNum = latest ? Number.parseInt(String(latest.orderNumber).replace(/\D/g, ''), 10) : 100
  const safeLast = Number.isFinite(lastNum) && lastNum >= 100 ? lastNum : 100
  return `#${safeLast + 1}`
}

// POST /api/orders (Public — Customer places order; server computes prices from MongoDB)
export async function createOrder(req, res) {
  try {
    const { tableId, items, paymentMethod = 'CASH', specialInstructions = '' } = req.body || {}

    // Resolve table by ObjectId OR qrToken
    let table = null
    if (tableId && mongoose.isValidObjectId(tableId)) {
      table = await Table.findById(tableId)
    } else if (tableId) {
      table = await Table.findOne({ qrToken: String(tableId).trim() })
    }
    if (!table) {
      return res.status(400).json({ message: 'Valid table is required to place an order.' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Please select at least one dish before ordering.' })
    }

    // Playbook Security Rule 1: NEVER trust frontend prices — always look up MenuItem in MongoDB
    const snapshotItems = []
    let maxPrep = 15

    for (const entry of items) {
      if (!entry?.menuItemId || !mongoose.isValidObjectId(entry.menuItemId)) {
        return res.status(400).json({ message: 'Invalid menu item ID in order.' })
      }
      const dbItem = await MenuItem.findById(entry.menuItemId).lean()
      if (!dbItem || dbItem.isAvailable === false) {
        return res.status(400).json({
          message: `${dbItem?.name || 'Selected dish'} is currently unavailable.`,
        })
      }
      const quantity = Math.max(1, Math.floor(Number(entry.quantity) || 1))
      const subtotal = Number((dbItem.price * quantity).toFixed(2))
      snapshotItems.push({
        menuItemId: dbItem._id,
        name: dbItem.name,
        price: dbItem.price,
        quantity,
        subtotal,
      })
      maxPrep = Math.max(maxPrep, dbItem.prepTime || 15)
    }

    const totalAmount = Number(
      snapshotItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2),
    )

    const orderNumber = await getNextOrderNumber()
    const allowedPayment = ['CASH', 'COUNTER', 'ONLINE'].includes(paymentMethod) ? paymentMethod : 'CASH'
    const config = await AppConfig.findOne({ key: 'default' }).lean()
    const initialStatus = config?.settings?.autoAcceptOrders ? 'ACCEPTED' : 'RECEIVED'

    const order = new Order({
      orderNumber,
      tableId: table._id,
      tableNumber: table.tableNumber,
      items: snapshotItems,
      totalAmount,
      orderStatus: initialStatus,
      paymentStatus: 'PENDING',
      paymentMethod: allowedPayment,
      specialInstructions: String(specialInstructions || '').trim().slice(0, 300),
      estMinutes: maxPrep >= 180 ? 'Pre-order (3 hrs)' : `${maxPrep}-${maxPrep + 8}`,
      statusChangedAt: new Date(),
    })

    // Playbook Security Rule 4: MongoDB is the source of truth — emit ONLY after save succeeds
    await order.save()

    // Mark table occupied automatically
    if (table.status === 'available') {
      table.status = 'occupied'
      await table.save()
    }

    const savedOrder = order.toObject()
    emitNewOrder(savedOrder)

    try {
      const notif = await Notification.create({
        type: 'ORDER',
        title: `New order ${savedOrder.orderNumber} received`,
        message: `Table ${savedOrder.tableNumber} placed an order worth ₹${totalAmount}.`,
      })
      emitNotification(notif.toObject())
    } catch {
      // Notification failure must not block order creation
    }

    return res.status(201).json(savedOrder)
  } catch (err) {
    console.error('createOrder error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to place order.' })
  }
}

// GET /api/orders (Kitchen & Admin)
export async function getOrders(_req, res) {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean()
    return res.status(200).json(orders)
  } catch (err) {
    console.error('getOrders error:', err.message)
    return res.status(500).json({ message: 'Failed to load orders.' })
  }
}

// GET /api/orders/:id (Public — Customer tracks their own order via unique ObjectId)
export async function getOrderById(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Order not found.' })
    }
    const order = await Order.findById(id).lean()
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' })
    }
    return res.status(200).json(order)
  } catch (err) {
    console.error('getOrderById error:', err.message)
    return res.status(500).json({ message: 'Failed to load order.' })
  }
}

// PATCH /api/orders/:id/status (Kitchen & Admin)
export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Order not found.' })
    }

    const orderStatus = String(req.body?.orderStatus || '').trim().toUpperCase()
    const allowed = ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED']
    if (!allowed.includes(orderStatus)) {
      return res.status(400).json({ message: `Invalid order status: ${orderStatus}` })
    }

    const order = await Order.findById(id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    const prevStatus = order.orderStatus
    order.orderStatus = orderStatus
    order.statusChangedAt = new Date()

    if (req.body?.assignedStaffId !== undefined) {
      order.assignedStaffId = String(req.body.assignedStaffId)
    }

    if (orderStatus === 'READY') order.estMinutes = 'Ready'
    else if (orderStatus === 'SERVED') order.estMinutes = 'Served'
    else if (orderStatus === 'COMPLETED') {
      order.estMinutes = 'Completed'
      order.paymentStatus = 'PAID'
    } else if (orderStatus === 'CANCELLED') {
      order.estMinutes = 'Cancelled'
    }

    await order.save()

    // Free table when all orders for that table are completed/cancelled/paid
    if (orderStatus === 'COMPLETED' || orderStatus === 'CANCELLED') {
      const remainingActive = await Order.countDocuments({
        tableId: order.tableId,
        _id: { $ne: order._id },
        orderStatus: { $nin: ['COMPLETED', 'CANCELLED'] },
        paymentStatus: 'PENDING',
      })
      if (remainingActive === 0) {
        await Table.findByIdAndUpdate(order.tableId, { $set: { status: 'available' } })
      }
    }

    const updated = order.toObject()
    emitOrderStatusUpdated(updated)

    if (orderStatus === 'READY' && prevStatus !== 'READY') {
      try {
        const notif = await Notification.create({
          type: 'KITCHEN',
          title: `Order ${updated.orderNumber} is Ready`,
          message: `Table ${updated.tableNumber} order is ready for pickup and serving.`,
        })
        emitNotification(notif.toObject())
      } catch {
        // Non-blocking notification
      }
    }

    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateOrderStatus error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to update order status.' })
  }
}

// PATCH /api/orders/:id (Kitchen & Admin — assign staff, update notes)
export async function updateOrder(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Order not found.' })
    }
    const updates = {}
    if (req.body?.assignedStaffId !== undefined) updates.assignedStaffId = String(req.body.assignedStaffId)
    if (req.body?.specialInstructions !== undefined) {
      updates.specialInstructions = String(req.body.specialInstructions).trim().slice(0, 300)
    }
    if (req.body?.estMinutes !== undefined) updates.estMinutes = String(req.body.estMinutes).trim()
    if (req.body?.paymentStatus !== undefined && ['PENDING', 'PAID'].includes(req.body.paymentStatus)) {
      updates.paymentStatus = req.body.paymentStatus
    }
    if (req.body?.paymentMethod !== undefined && ['CASH', 'COUNTER', 'ONLINE'].includes(req.body.paymentMethod)) {
      updates.paymentMethod = req.body.paymentMethod
    }

    const updated = await Order.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean()
    if (!updated) return res.status(404).json({ message: 'Order not found.' })
    emitOrderStatusUpdated(updated)
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateOrder error:', err.message)
    return res.status(500).json({ message: 'Failed to update order.' })
  }
}

// PATCH /api/orders/:id/payment (Public — Customer bill settlement / method choice)
export async function updateOrderPayment(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Order not found.' })
    }
    const updates = {}
    if (req.body?.paymentMethod && ['CASH', 'COUNTER', 'ONLINE'].includes(req.body.paymentMethod)) {
      updates.paymentMethod = req.body.paymentMethod
    }
    if (req.body?.paymentStatus && ['PENDING', 'PAID'].includes(req.body.paymentStatus)) {
      updates.paymentStatus = req.body.paymentStatus
    }

    const updated = await Order.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean()
    if (!updated) return res.status(404).json({ message: 'Order not found.' })

    if (updated.paymentStatus === 'PAID') {
      const remainingUnpaid = await Order.countDocuments({
        tableId: updated.tableId,
        paymentStatus: 'PENDING',
        orderStatus: { $ne: 'CANCELLED' },
      })
      if (remainingUnpaid === 0) {
        await Table.findByIdAndUpdate(updated.tableId, { $set: { status: 'available' } })
      }
    }

    emitOrderStatusUpdated(updated)
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateOrderPayment error:', err.message)
    return res.status(500).json({ message: 'Failed to update payment status.' })
  }
}
