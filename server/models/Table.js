import crypto from 'node:crypto'
import mongoose from 'mongoose'

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    qrToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: () => `tbl_${crypto.randomBytes(6).toString('hex')}`,
      validate: {
        validator: (value) => typeof value === 'string' && value.length >= 6 && !/^\d+$/.test(value),
        message: 'qrToken must be a random non-numeric string (e.g. tbl_8f7a92)',
      },
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      default: 4,
    },
    floor: {
      type: String,
      trim: true,
      default: 'Ground Floor',
    },
    section: {
      type: String,
      trim: true,
      default: 'Main Dining',
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'reserved', 'cleaning'],
      default: 'available',
    },
    qrActive: {
      type: Boolean,
      default: true,
    },
    qrGeneratedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
)

const Table = mongoose.model('Table', tableSchema)

export default Table
