import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['ORDER', 'KITCHEN', 'STOCK', 'SYSTEM'],
      default: 'SYSTEM',
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, default: '', trim: true },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
)

const Notification = mongoose.model('Notification', notificationSchema)
export default Notification
