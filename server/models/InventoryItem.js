import mongoose from 'mongoose'

const stockHistorySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['IN', 'OUT', 'SET', 'restock', 'usage', 'set'], required: true },
    amount: { type: Number, required: true },
    note: { type: String, default: '', trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const inventoryItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Pantry', trim: true },
    unit: { type: String, default: 'kg', trim: true },
    quantity: { type: Number, default: 0, min: 0 },
    minThreshold: { type: Number, default: 5, min: 0 },
    costPerUnit: { type: Number, default: 0, min: 0 },
    supplier: { type: String, default: '', trim: true },
    lastUpdated: { type: Date, default: Date.now },
    history: { type: [stockHistorySchema], default: [] },
  },
  { timestamps: true },
)

const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema)
export default InventoryItem
