import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { Table } from '../models/index.js'

const randomToken = (prefix = 'tbl') => `${prefix}_${crypto.randomBytes(6).toString('hex')}`

function buildQrUrl(req, token) {
  const origin = process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`
  return `${origin.replace(/\/$/, '')}/table/${token}`
}

function extractQrToken(rawInput) {
  const input = String(rawInput || '').trim()
  if (!input) return ''

  // Handle full URLs like https://yourapp.com/table/tbl_8f7a92 or paths /table/tbl_8f7a92
  const match = input.match(/\/table\/([A-Za-z0-9_-]+)/i)
  if (match?.[1]) return match[1].trim()

  // Handle query param ?token=tbl_8f7a92 or ?table=tbl_8f7a92
  try {
    if (input.startsWith('http://') || input.startsWith('https://')) {
      const parsed = new URL(input)
      const qToken = parsed.searchParams.get('token') || parsed.searchParams.get('table')
      if (qToken) return qToken.trim()
      const segments = parsed.pathname.split('/').filter(Boolean)
      if (segments.length) return segments[segments.length - 1].trim()
    }
  } catch {
    // Fall through to raw token validation
  }

  return input
}

// POST /api/tables/scan (Public — validates scanned QR payload or manual table code)
export async function scanTableQr(req, res) {
  try {
    const rawData = req.body?.qrData ?? req.body?.token ?? ''
    const qrToken = extractQrToken(rawData)

    if (!qrToken || qrToken.length < 4 || /^\d+$/.test(qrToken)) {
      return res.status(400).json({
        message: 'Invalid QR code. Please scan a valid QuickServe table QR code.',
      })
    }

    const table = await Table.findOne({ qrToken }).lean()
    if (!table) {
      return res.status(404).json({
        message: 'This QR code is not linked to an active table.',
      })
    }

    if (table.qrActive === false) {
      return res.status(403).json({
        message: `Table ${table.tableNumber} QR code is currently disabled. Please ask a server for help.`,
      })
    }

    return res.status(200).json({
      table,
      redirectPath: `/table/${table.qrToken}`,
    })
  } catch (err) {
    console.error('scanTableQr error:', err.message)
    return res.status(500).json({ message: 'Failed to verify QR code.' })
  }
}

// GET /api/tables/:token (Public — Customer QR scan)
export async function getTableByToken(req, res) {
  try {
    const token = String(req.params.token || '').trim()
    const table = await Table.findOne({ qrToken: token }).lean()
    if (!table) {
      return res.status(404).json({ message: 'Table not found for this QR code.' })
    }
    if (table.qrActive === false) {
      return res.status(403).json({ message: 'This table QR code is currently disabled.' })
    }
    return res.status(200).json(table)
  } catch (err) {
    console.error('getTableByToken error:', err.message)
    return res.status(500).json({ message: 'Failed to resolve table.' })
  }
}

// GET /api/tables (Admin)
export async function getTables(_req, res) {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 }).lean()
    return res.status(200).json(tables)
  } catch (err) {
    console.error('getTables error:', err.message)
    return res.status(500).json({ message: 'Failed to load tables.' })
  }
}

// POST /api/tables (Admin)
export async function createTable(req, res) {
  try {
    const tableNumber = Number(req.body?.tableNumber)
    if (!Number.isInteger(tableNumber) || tableNumber < 1) {
      return res.status(400).json({ message: 'Valid table number (1+) is required.' })
    }
    const existing = await Table.findOne({ tableNumber })
    if (existing) {
      return res.status(409).json({ message: `Table ${tableNumber} already exists.` })
    }

    const table = await Table.create({
      tableNumber,
      qrToken: req.body?.qrToken && String(req.body.qrToken).length >= 6 && !/^\d+$/.test(String(req.body.qrToken))
        ? String(req.body.qrToken).trim()
        : randomToken('tbl'),
      capacity: Math.max(1, Number(req.body?.capacity) || 4),
      floor: String(req.body?.floor || 'Ground Floor').trim(),
      section: String(req.body?.section || 'Main Dining').trim(),
      status: req.body?.status || 'available',
      qrActive: true,
      qrGeneratedAt: new Date(),
    })
    return res.status(201).json(table)
  } catch (err) {
    console.error('createTable error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to create table.' })
  }
}

// PATCH /api/tables/:id (Admin)
export async function updateTable(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Table not found.' })
    }
    const updates = {}
    if (req.body?.tableNumber !== undefined) {
      const num = Number(req.body.tableNumber)
      const clash = await Table.findOne({ _id: { $ne: id }, tableNumber: num })
      if (clash) return res.status(409).json({ message: `Table ${num} already exists.` })
      updates.tableNumber = num
    }
    if (req.body?.capacity !== undefined) updates.capacity = Math.max(1, Number(req.body.capacity) || 1)
    if (req.body?.floor !== undefined) updates.floor = String(req.body.floor).trim()
    if (req.body?.section !== undefined) updates.section = String(req.body.section).trim()
    if (req.body?.status !== undefined) updates.status = req.body.status
    if (req.body?.qrActive !== undefined) updates.qrActive = Boolean(req.body.qrActive)

    const updated = await Table.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Table not found.' })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateTable error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to update table.' })
  }
}

// DELETE /api/tables/:id (Admin)
export async function deleteTable(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Table not found.' })
    }
    await Table.findByIdAndDelete(id)
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteTable error:', err.message)
    return res.status(500).json({ message: 'Failed to delete table.' })
  }
}

// GET /api/qr-codes (Admin)
export async function getQrCodes(req, res) {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 }).lean()
    const list = tables.map((t) => ({
      _id: `qr_${t._id}`,
      targetId: t._id,
      targetType: 'TABLE',
      label: `Table ${t.tableNumber}`,
      subLabel: `${t.floor || 'Ground Floor'} · ${t.section || 'Main Dining'} (${t.capacity} seats)`,
      qrToken: t.qrToken,
      url: buildQrUrl(req, t.qrToken),
      isActive: t.qrActive !== false,
      updatedAt: t.qrGeneratedAt || t.updatedAt || new Date().toISOString(),
    }))
    return res.status(200).json(list)
  } catch (err) {
    console.error('getQrCodes error:', err.message)
    return res.status(500).json({ message: 'Failed to load QR codes.' })
  }
}

// PATCH /api/qr-codes/:targetId/active (Admin)
export async function toggleQrActive(req, res) {
  try {
    const { targetId } = req.params
    if (!mongoose.isValidObjectId(targetId)) {
      return res.status(404).json({ message: 'Table not found.' })
    }
    const isActive = Boolean(req.body?.isActive)
    const table = await Table.findByIdAndUpdate(
      targetId,
      { $set: { qrActive: isActive, qrGeneratedAt: new Date() } },
      { new: true },
    )
    if (!table) return res.status(404).json({ message: 'Table not found.' })
    return res.status(200).json({ targetId, isActive })
  } catch (err) {
    console.error('toggleQrActive error:', err.message)
    return res.status(500).json({ message: 'Failed to update QR status.' })
  }
}

// POST /api/qr-codes/:targetId/regenerate (Admin)
export async function regenerateQrToken(req, res) {
  try {
    const { targetId } = req.params
    if (!mongoose.isValidObjectId(targetId)) {
      return res.status(404).json({ message: 'Table not found.' })
    }
    const qrToken = randomToken('tbl')
    const table = await Table.findByIdAndUpdate(
      targetId,
      { $set: { qrToken, qrGeneratedAt: new Date() } },
      { new: true },
    )
    if (!table) return res.status(404).json({ message: 'Table not found.' })
    return res.status(200).json({ targetId, qrToken, url: buildQrUrl(req, qrToken) })
  } catch (err) {
    console.error('regenerateQrToken error:', err.message)
    return res.status(500).json({ message: 'Failed to regenerate QR token.' })
  }
}
