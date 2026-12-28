import mongoose from 'mongoose'

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['Owner / Admin', 'Manager', 'Chef', 'Kitchen Helper', 'Waiter', 'Cashier'],
      default: 'Waiter',
    },
    email: { type: String, default: '', trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true },
    shift: { type: String, default: 'Morning (09:00 – 17:00)', trim: true },
    isActive: { type: Boolean, default: true },
    onShift: { type: Boolean, default: true },
    joinedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  { timestamps: true },
)

const Staff = mongoose.model('Staff', staffSchema)
export default Staff
