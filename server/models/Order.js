import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    // Snapshot name and price at order time so future menu edits do not alter past bills
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  },
)

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
      index: true,
    },
    tableNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    // Keep kitchen fulfillment status separate from payment status
    orderStatus: {
      type: String,
      enum: ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED'],
      default: 'RECEIVED',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID'],
      default: 'PENDING',
    },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'COUNTER', 'ONLINE'],
      default: 'CASH',
    },
    specialInstructions: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    estMinutes: {
      type: String,
      default: '15-20',
      trim: true,
    },
    assignedStaffId: {
      type: String,
      default: '',
      trim: true,
    },
    statusChangedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
)

orderSchema.pre('validate', function () {
  if (Array.isArray(this.items) && this.items.length > 0) {
    let computedTotal = 0
    for (const item of this.items) {
      if (typeof item.price === 'number' && typeof item.quantity === 'number') {
        item.subtotal = Number((item.price * item.quantity).toFixed(2))
        computedTotal += item.subtotal
      }
    }
    if (this.totalAmount == null || this.isModified('items')) {
      this.totalAmount = Number(computedTotal.toFixed(2))
    }
  }
})

orderSchema.index({ orderStatus: 1, createdAt: -1 })

const Order = mongoose.model('Order', orderSchema)

export default Order
