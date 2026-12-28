import mongoose from 'mongoose'
import { Notification, ServiceRequest, Table } from '../models/index.js'
import {
  emitNotification,
  emitWaiterRequest,
  emitWaiterRequestResolved,
} from '../sockets/orderSocket.js'

// POST /api/service-requests (Public — Customer calls waiter or requests bill)
export async function createServiceRequest(req, res) {
  try {
    const { tableId, tableNumber, type = 'CALL_WAITER' } = req.body || {}
    let table = null
    if (tableId && mongoose.isValidObjectId(tableId)) {
      table = await Table.findById(tableId).lean()
    } else if (tableNumber) {
      table = await Table.findOne({ tableNumber: Number(tableNumber) }).lean()
    }
    if (!table) {
      return res.status(400).json({ message: 'Valid table is required.' })
    }

    const reqType = type === 'REQUEST_BILL' ? 'REQUEST_BILL' : 'CALL_WAITER'
    const entry = await ServiceRequest.create({
      tableId: table._id,
      tableNumber: table.tableNumber,
      type: reqType,
      status: 'OPEN',
    })

    const payload = entry.toObject()
    emitWaiterRequest(payload)

    try {
      const notif = await Notification.create({
        type: 'KITCHEN',
        title: `Table ${table.tableNumber} requested assistance`,
        message: reqType === 'CALL_WAITER' ? 'Waiter call triggered from QR menu.' : 'Bill request received.',
      })
      emitNotification(notif.toObject())
    } catch {
      // Non-blocking notification
    }

    return res.status(201).json(payload)
  } catch (err) {
    console.error('createServiceRequest error:', err.message)
    return res.status(500).json({ message: 'Failed to send service request.' })
  }
}

// GET /api/service-requests (Kitchen & Admin)
export async function getServiceRequests(_req, res) {
  try {
    const list = await ServiceRequest.find({ status: 'OPEN' }).sort({ createdAt: -1 }).lean()
    return res.status(200).json(list)
  } catch (err) {
    console.error('getServiceRequests error:', err.message)
    return res.status(500).json({ message: 'Failed to load service requests.' })
  }
}

// PATCH /api/service-requests/:id/resolve (Kitchen & Admin)
export async function resolveServiceRequest(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Service request not found.' })
    }
    const updated = await ServiceRequest.findByIdAndUpdate(
      id,
      { $set: { status: 'RESOLVED', resolvedAt: new Date() } },
      { new: true },
    ).lean()
    if (!updated) return res.status(404).json({ message: 'Service request not found.' })
    emitWaiterRequestResolved(updated)
    return res.status(200).json(updated)
  } catch (err) {
    console.error('resolveServiceRequest error:', err.message)
    return res.status(500).json({ message: 'Failed to resolve request.' })
  }
}
