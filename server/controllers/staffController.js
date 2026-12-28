import mongoose from 'mongoose'
import { AppConfig, Staff } from '../models/index.js'

const STAFF_ROLES = ['Owner / Admin', 'Manager', 'Chef', 'Kitchen Helper', 'Waiter', 'Cashier']

async function getConfigDoc() {
  let doc = await AppConfig.findOne({ key: 'default' })
  if (!doc) doc = await AppConfig.create({ key: 'default' })
  return doc
}

// GET /api/staff (Kitchen & Admin)
export async function getStaff(_req, res) {
  try {
    const [staff, config] = await Promise.all([
      Staff.find().sort({ createdAt: -1 }).lean(),
      getConfigDoc(),
    ])
    return res.status(200).json({
      staff,
      roles: STAFF_ROLES,
      permissions: config.rolePermissions,
    })
  } catch (err) {
    console.error('getStaff error:', err.message)
    return res.status(500).json({ message: 'Failed to load staff.' })
  }
}

// POST /api/staff (Admin)
export async function createStaff(req, res) {
  try {
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Staff name is required.' })
    const entry = await Staff.create({
      name,
      role: STAFF_ROLES.includes(req.body?.role) ? req.body.role : 'Waiter',
      email: String(req.body?.email || '').trim().toLowerCase(),
      phone: String(req.body?.phone || '').trim(),
      shift: String(req.body?.shift || 'Morning (09:00 – 17:00)').trim(),
      isActive: req.body?.isActive !== false,
      onShift: req.body?.onShift !== false,
      joinedAt: req.body?.joinedAt || new Date().toISOString().slice(0, 10),
    })
    return res.status(201).json(entry)
  } catch (err) {
    console.error('createStaff error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to add staff member.' })
  }
}

// PATCH /api/staff/:id (Admin)
export async function updateStaff(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Staff member not found.' })
    const updates = {}
    for (const key of ['name', 'email', 'phone', 'shift']) {
      if (req.body?.[key] !== undefined) updates[key] = String(req.body[key]).trim()
    }
    if (req.body?.role && STAFF_ROLES.includes(req.body.role)) updates.role = req.body.role
    if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive)
    if (req.body?.onShift !== undefined) updates.onShift = Boolean(req.body.onShift)

    const updated = await Staff.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Staff member not found.' })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateStaff error:', err.message)
    return res.status(500).json({ message: 'Failed to update staff member.' })
  }
}

// DELETE /api/staff/:id (Admin)
export async function deleteStaff(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Staff member not found.' })
    await Staff.findByIdAndDelete(id)
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteStaff error:', err.message)
    return res.status(500).json({ message: 'Failed to delete staff member.' })
  }
}

// PATCH /api/staff/permissions (Admin)
export async function updateRolePermissions(req, res) {
  try {
    const { role, moduleKey, allowed } = req.body || {}
    if (!role || !moduleKey) {
      return res.status(400).json({ message: 'Role and moduleKey are required.' })
    }
    const config = await getConfigDoc()
    const perms = { ...(config.rolePermissions || {}) }
    perms[role] = { ...(perms[role] || {}), [moduleKey]: Boolean(allowed) }
    config.rolePermissions = perms
    config.markModified('rolePermissions')
    await config.save()
    return res.status(200).json(config.rolePermissions)
  } catch (err) {
    console.error('updateRolePermissions error:', err.message)
    return res.status(500).json({ message: 'Failed to update permissions.' })
  }
}
