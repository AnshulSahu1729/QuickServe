import mongoose from 'mongoose'

const hallSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, default: 40 },
    pricePerSlot: { type: Number, default: 0, min: 0 },
    floor: { type: String, default: 'First Floor', trim: true },
    description: { type: String, default: '', trim: true },
    amenities: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['available', 'booked', 'maintenance'],
      default: 'available',
    },
  },
  { timestamps: true },
)

const Hall = mongoose.model('Hall', hallSchema)
export default Hall
