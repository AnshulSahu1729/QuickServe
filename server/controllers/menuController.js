import mongoose from 'mongoose'
import { Category, MenuItem } from '../models/index.js'
import { emitMenuUpdated } from '../sockets/orderSocket.js'

function attachCategoryNames(items, categories) {
  const catMap = new Map(categories.map((c) => [String(c._id), c.name]))
  return items.map((item) => ({
    ...item,
    category: catMap.get(String(item.categoryId)) || 'Uncategorized',
  }))
}

// GET /api/menu (Public — active categories and all menu items with isAvailable flag)
export async function getMenu(_req, res) {
  try {
    const [categories, rawItems] = await Promise.all([
      Category.find({ isActive: true }).sort({ createdAt: 1, name: 1 }).lean(),
      MenuItem.find().sort({ createdAt: 1, name: 1 }).lean(),
    ])
    const activeIds = new Set(categories.map((c) => String(c._id)))
    const items = attachCategoryNames(
      rawItems.filter((item) => activeIds.has(String(item.categoryId))),
      categories,
    )
    return res.status(200).json({ categories, items })
  } catch (err) {
    console.error('getMenu error:', err.message)
    return res.status(500).json({ message: 'Failed to load menu.' })
  }
}

// GET /api/menu/admin (Admin — all categories & items including inactive)
export async function getAdminMenu(_req, res) {
  try {
    const [categories, rawItems] = await Promise.all([
      Category.find().sort({ createdAt: 1, name: 1 }).lean(),
      MenuItem.find().sort({ createdAt: -1, name: 1 }).lean(),
    ])
    const items = attachCategoryNames(rawItems, categories)
    return res.status(200).json({ categories, items })
  } catch (err) {
    console.error('getAdminMenu error:', err.message)
    return res.status(500).json({ message: 'Failed to load admin menu.' })
  }
}

// POST /api/menu (Admin)
export async function createMenuItem(req, res) {
  try {
    const name = String(req.body?.name || '').trim()
    const price = Number(req.body?.price)
    if (!name || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: 'Valid dish name and price are required.' })
    }

    let category = null
    if (req.body?.categoryId && mongoose.isValidObjectId(req.body.categoryId)) {
      category = await Category.findById(req.body.categoryId)
    }
    if (!category && req.body?.category) {
      category = await Category.findOne({ name: String(req.body.category).trim() })
    }
    if (!category) {
      return res.status(400).json({ message: 'Valid category is required.' })
    }

    const item = await MenuItem.create({
      name,
      price,
      description: String(req.body?.description || '').trim(),
      image: String(req.body?.image || '').trim(),
      categoryId: category._id,
      isAvailable: req.body?.isAvailable !== false,
      prepTime: Math.max(0, Number(req.body?.prepTime) || 15),
      dietaryType: ['veg', 'non-veg'].includes(req.body?.dietaryType) ? req.body.dietaryType : '',
    })

    const result = { ...item.toObject(), category: category.name }
    emitMenuUpdated({ action: 'created', item: result })
    return res.status(201).json(result)
  } catch (err) {
    console.error('createMenuItem error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to add menu item.' })
  }
}

// PATCH /api/menu/:id (Admin — edit price or toggle isAvailable)
export async function updateMenuItem(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Menu item not found.' })
    }

    const updates = {}
    if (req.body?.name !== undefined) updates.name = String(req.body.name).trim()
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price)
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: 'Price must be a non-negative number.' })
      }
      updates.price = price
    }
    if (req.body?.description !== undefined) updates.description = String(req.body.description).trim()
    if (req.body?.image !== undefined) updates.image = String(req.body.image).trim()
    if (req.body?.isAvailable !== undefined) updates.isAvailable = Boolean(req.body.isAvailable)
    if (req.body?.prepTime !== undefined) updates.prepTime = Math.max(0, Number(req.body.prepTime) || 0)
    if (req.body?.dietaryType !== undefined && ['', 'veg', 'non-veg'].includes(req.body.dietaryType)) {
      updates.dietaryType = req.body.dietaryType
    }
    if (req.body?.categoryId !== undefined && mongoose.isValidObjectId(req.body.categoryId)) {
      updates.categoryId = req.body.categoryId
    }

    const updated = await MenuItem.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean()
    if (!updated) return res.status(404).json({ message: 'Menu item not found.' })

    const cat = await Category.findById(updated.categoryId).lean()
    const result = { ...updated, category: cat?.name || 'Uncategorized' }
    emitMenuUpdated({ action: 'updated', item: result })
    return res.status(200).json(result)
  } catch (err) {
    console.error('updateMenuItem error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to update menu item.' })
  }
}

// DELETE /api/menu/:id (Admin)
export async function deleteMenuItem(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Menu item not found.' })
    }
    await MenuItem.findByIdAndDelete(id)
    emitMenuUpdated({ action: 'deleted', id })
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteMenuItem error:', err.message)
    return res.status(500).json({ message: 'Failed to delete menu item.' })
  }
}

// POST /api/categories (Admin)
export async function createCategory(req, res) {
  try {
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Category name is required.' })
    const clash = await Category.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') })
    if (clash) return res.status(409).json({ message: 'A category with this name already exists.' })
    const category = await Category.create({
      name,
      image: String(req.body?.image || '').trim(),
      isActive: req.body?.isActive !== false,
    })
    emitMenuUpdated({ action: 'category-created', category })
    return res.status(201).json(category)
  } catch (err) {
    console.error('createCategory error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to create category.' })
  }
}

// PATCH /api/categories/:id (Admin)
export async function updateCategory(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Category not found.' })
    }
    const updates = {}
    if (req.body?.name !== undefined) updates.name = String(req.body.name).trim()
    if (req.body?.image !== undefined) updates.image = String(req.body.image).trim()
    if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive)

    const updated = await Category.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    if (!updated) return res.status(404).json({ message: 'Category not found.' })
    emitMenuUpdated({ action: 'category-updated', category: updated })
    return res.status(200).json(updated)
  } catch (err) {
    console.error('updateCategory error:', err.message)
    return res.status(500).json({ message: err.message || 'Failed to update category.' })
  }
}

// DELETE /api/categories/:id (Admin)
export async function deleteCategory(req, res) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Category not found.' })
    }
    const count = await MenuItem.countDocuments({ categoryId: id })
    if (count > 0) {
      return res.status(400).json({ message: `Cannot delete category with ${count} dish(es). Move or delete them first.` })
    }
    await Category.findByIdAndDelete(id)
    emitMenuUpdated({ action: 'category-deleted', id })
    return res.status(200).json({ deleted: true, id })
  } catch (err) {
    console.error('deleteCategory error:', err.message)
    return res.status(500).json({ message: 'Failed to delete category.' })
  }
}
