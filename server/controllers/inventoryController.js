import mongoose from 'mongoose'
import { InventoryItem, Notification } from '../models/index.js'
import { emitNotification } from '../sockets/orderSocket.js'

// GET /api/inventory
export async function getInventory(_req, res) {
  try {
    const items = await InventoryItem.find().sort({ name: 1 }).lean()
    return res.status(200).json(items)
  } catch (err) {
    console.error('getInventory error:', err.message)
    return res.status(500).json({ message: 'Failed to load inventory.' })
  }
}

// POST /api/inventory
export async function createInventoryItem(req, res) {
  try {
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Item name is required.' })
    const quantity = Math.max(0, Number(req.body?.quantity) || 0)
    const entry = await InventoryItem.create({
      name,
      category: String(req.body?.category || 'Pantry').trim(),
      unit: String(req.body?.unit || 'kg').trim(),
      quantity,
      minThreshold: Math.max(0, Number(req.body?.minThreshold) || 5),
      costPerUnit: Math.max(0, Number(req.body?.costPerUnit) || 0),
      supplier: String(req.body?.supplier || '').trim(),
      lastUpdated: new Date(),
      history: [{ type: 'restock', amount: quantity, note: 'Initial stock entry' }],
    })
    return res.status(201).json(entry)
  } catch (err) {
    console.error('createInventoryItem error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to add inventory item.' })
  }
}

// PATCH /api/inventory/:id
export async function updateInventoryItem(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Inventory item not found.' })
    }
    const updates = { lastUpdated: new Date() }
    for (const key of ['name', 'category', 'unit', 'supplier']) {
      if (req.body?.[key] !== undefined) updates[key] = String(req.body[key]).trim()
    }
    for (const key of ['quantity', 'minThreshold', 'costPerUnit']) {
      if (req.body?.[key] !== undefined) updates[key] = Math.max(0, Number(req.body[key]) || 0)
    }

    const updated = await InventoryItem.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Inventory item not found.' })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateInventoryItem error:', err.message)
    return res.status(500).json({ message: 'Failed to update inventory item.' })
  }
}

// POST /api/inventory/:id/adjust
export async function adjustInventoryStock(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Inventory item not found.' })
    }
    const item = await InventoryItem.findById(id)
    if (!item) return res.status(404).json({ message: 'Inventory item not found.' })

    const rawType = String(req.body?.type || 'IN').trim()
    const upper = rawType.toUpperCase()
    const isAdd = upper === 'IN' || upper === 'RESTOCK'
    const isDeduct = upper === 'OUT' || upper === 'USAGE'
    const isSet = upper === 'SET'
    const type = isDeduct ? 'OUT' : isSet ? 'SET' : 'IN'
    const num = Math.max(0, Number(req.body?.amount) || 0)
    const note = String(req.body?.note || '').trim()

    if (isAdd) item.quantity = Number((item.quantity + num).toFixed(2))
    else if (isDeduct) item.quantity = Number(Math.max(0, item.quantity - num).toFixed(2))
    else item.quantity = Number(num.toFixed(2))

    item.lastUpdated = new Date()
    item.history.unshift({ type, amount: num, note, createdAt: new Date() })
    if (item.history.length > 30) item.history = item.history.slice(0, 30)
    await item.save()

    if (item.quantity <= item.minThreshold) {
      try {
        const notif = await Notification.create({
          type: 'STOCK',
          title: item.quantity === 0 ? `Out of stock: ${item.name}` : `Low stock: ${item.name}`,
          message: `Current quantity is ${item.quantity} ${item.unit} (threshold: ${item.minThreshold} ${item.unit}).`,
        })
        emitNotification(notif.toObject())
      } catch {
        // Non-blocking
      }
    }

    return res.status(200).json(item)
  } catch (err) {
    console.error('adjustInventoryStock error:', err.message)
    return res.status(500).json({ message: 'Failed to adjust stock.' })
  }
}

// DELETE /api/inventory/:id
export async function deleteInventoryItem(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Inventory item not found.' })
    }
    await InventoryItem.findByIdAndDelete(id)
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteInventoryItem error:', err.message)
    return res.status(500).json({ message: 'Failed to delete inventory item.' })
  }
}
