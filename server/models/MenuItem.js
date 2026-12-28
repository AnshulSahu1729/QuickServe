import mongoose from 'mongoose'

const menuItemSchema = new mongoose.Schema(
  {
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
    description: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    prepTime: {
      type: Number,
      default: 15,
      min: 0,
    },
    dietaryType: {
      type: String,
      enum: ['', 'veg', 'non-veg'],
      default: '',
    },
  },
  {
    timestamps: true,
  },
)

menuItemSchema.index({ categoryId: 1, isAvailable: 1 })

const MenuItem = mongoose.model('MenuItem', menuItemSchema)

export default MenuItem
