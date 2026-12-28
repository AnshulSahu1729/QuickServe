import mongoose from 'mongoose'

const hallBookingSchema = new mongoose.Schema(
  {
    hallId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hall', required: true, index: true },
    hallName: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    eventType: { type: String, default: 'Birthday Party', trim: true },
    eventDate: { type: String, required: true, trim: true },
    timeSlot: { type: String, default: 'Evening (06:00 PM – 10:00 PM)', trim: true },
    guestCount: { type: Number, required: true, min: 1, default: 20 },
    totalAmount: { type: Number, default: 0, min: 0 },
    advancePaid: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
    },
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true },
)

const HallBooking = mongoose.model('HallBooking', hallBookingSchema)
export default HallBooking
