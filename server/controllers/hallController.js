import mongoose from 'mongoose'
import { Hall, HallBooking, Notification } from '../models/index.js'
import { emitNotification } from '../sockets/orderSocket.js'

const HALL_EVENT_TYPES = [
  'Birthday Party',
  'Wedding Reception',
  'Corporate Event',
  'Anniversary Dinner',
  'Private Celebration',
  'Kitty Party',
  'Other',
]

// GET /api/halls
export async function getHallsData(_req, res) {
  try {
    const [halls, bookings] = await Promise.all([
      Hall.find().sort({ createdAt: 1 }).lean(),
      HallBooking.find().sort({ createdAt: -1 }).lean(),
    ])
    return res.status(200).json({ halls, bookings, eventTypes: HALL_EVENT_TYPES })
  } catch (err) {
    console.error('getHallsData error:', err.message)
    return res.status(500).json({ message: 'Failed to load halls data.' })
  }
}

// POST /api/halls
export async function createHall(req, res) {
  try {
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Hall name is required.' })
    const hall = await Hall.create({
      name,
      capacity: Math.max(1, Number(req.body?.capacity) || 40),
      pricePerSlot: Math.max(0, Number(req.body?.pricePerSlot) || 0),
      floor: String(req.body?.floor || 'First Floor').trim(),
      description: String(req.body?.description || '').trim(),
      amenities: Array.isArray(req.body?.amenities) ? req.body.amenities : [],
      status: req.body?.status || 'available',
    })
    return res.status(201).json(hall)
  } catch (err) {
    console.error('createHall error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to create hall.' })
  }
}

// PATCH /api/halls/:id
export async function updateHall(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Hall not found.' })
    const updates = {}
    for (const key of ['name', 'floor', 'description', 'status']) {
      if (req.body?.[key] !== undefined) updates[key] = String(req.body[key]).trim()
    }
    if (req.body?.capacity !== undefined) updates.capacity = Math.max(1, Number(req.body.capacity) || 1)
    if (req.body?.pricePerSlot !== undefined) updates.pricePerSlot = Math.max(0, Number(req.body.pricePerSlot) || 0)
    if (Array.isArray(req.body?.amenities)) updates.amenities = req.body.amenities

    const updated = await Hall.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Hall not found.' })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateHall error:', err.message)
    return res.status(500).json({ message: 'Failed to update hall.' })
  }
}

// DELETE /api/halls/:id
export async function deleteHall(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Hall not found.' })
    await Hall.findByIdAndDelete(id)
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteHall error:', err.message)
    return res.status(500).json({ message: 'Failed to delete hall.' })
  }
}

// POST /api/hall-bookings
export async function createHallBooking(req, res) {
  try {
    let hall = null
    if (req.body?.hallId && mongoose.isValidObjectId(req.body.hallId)) {
      hall = await Hall.findById(req.body.hallId).lean()
    } else {
      hall = await Hall.findOne().lean()
    }
    if (!hall) return res.status(400).json({ message: 'Please add a hall first.' })

    const booking = await HallBooking.create({
      hallId: hall._id,
      hallName: hall.name,
      customerName: String(req.body?.customerName || '').trim(),
      phone: String(req.body?.phone || '').trim(),
      eventType: String(req.body?.eventType || 'Birthday Party').trim(),
      eventDate: String(req.body?.eventDate || new Date().toISOString().slice(0, 10)).trim(),
      timeSlot: String(req.body?.timeSlot || 'Evening (06:00 PM – 10:00 PM)').trim(),
      guestCount: Math.max(1, Number(req.body?.guestCount) || 20),
      totalAmount: Math.max(0, Number(req.body?.totalAmount) || hall.pricePerSlot || 0),
      advancePaid: Math.max(0, Number(req.body?.advancePaid) || 0),
      status: req.body?.status || 'PENDING',
      notes: String(req.body?.notes || '').trim(),
    })

    try {
      const notif = await Notification.create({
        type: 'ORDER',
        title: `Hall booking: ${booking.eventType}`,
        message: `${booking.customerName} booked ${hall.name} for ${booking.eventDate} (${booking.guestCount} guests).`,
      })
      emitNotification(notif.toObject())
    } catch {
      // Non-blocking
    }

    return res.status(201).json(booking)
  } catch (err) {
    console.error('createHallBooking error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to create booking.' })
  }
}

// PATCH /api/hall-bookings/:id
export async function updateHallBooking(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Booking not found.' })
    const updates = {}
    for (const key of ['customerName', 'phone', 'eventType', 'eventDate', 'timeSlot', 'status', 'notes']) {
      if (req.body?.[key] !== undefined) updates[key] = String(req.body[key]).trim()
    }
    for (const key of ['guestCount', 'totalAmount', 'advancePaid']) {
      if (req.body?.[key] !== undefined) updates[key] = Math.max(0, Number(req.body[key]) || 0)
    }
    if (req.body?.hallId && mongoose.isValidObjectId(req.body.hallId)) {
      const hall = await Hall.findById(req.body.hallId).lean()
      if (hall) {
        updates.hallId = hall._id
        updates.hallName = hall.name
      }
    }

    const updated = await HallBooking.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Booking not found.' })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateHallBooking error:', err.message)
    return res.status(500).json({ message: 'Failed to update booking.' })
  }
}

// DELETE /api/hall-bookings/:id
export async function deleteHallBooking(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Booking not found.' })
    await HallBooking.findByIdAndDelete(id)
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteHallBooking error:', err.message)
    return res.status(500).json({ message: 'Failed to delete booking.' })
  }
}
