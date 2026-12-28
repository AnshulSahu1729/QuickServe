import mongoose from 'mongoose'

const serviceRequestSchema = new mongoose.Schema(
  {
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
      index: true,
    },
    tableNumber: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ['CALL_WAITER', 'REQUEST_BILL'],
      default: 'CALL_WAITER',
    },
    status: {
      type: String,
      enum: ['OPEN', 'RESOLVED'],
      default: 'OPEN',
      index: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

const ServiceRequest = mongoose.model('ServiceRequest', serviceRequestSchema)
export default ServiceRequest
