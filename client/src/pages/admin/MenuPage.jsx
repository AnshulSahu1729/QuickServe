import { useEffect, useMemo, useState } from 'react'
import {
  Clock,
  FolderPlus,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  inputClass,
  Modal,
  StatusBadge,
  Toast,
  ToggleSwitch,
} from './components/AdminUI.jsx'
import DietaryMark from '../customer/components/DietaryMark.jsx'
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getAdminMenu,
  getSettings,
  updateCategory,
  updateMenuItem,
} from '../../services/api.js'
import { formatMoney, getItemDietary } from './adminUtils.js'

const EMPTY_FORM = {
  name: '',
  categoryId: '',
  price: '',
  prepTime: 15,
  description: '',
  dietaryType: 'veg',
  image: '',
  isAvailable: true,
}

export default function MenuPage() {
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [dietaryFilter, setDietaryFilter] = useState('ALL')

  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [catModalOpen, setCatModalOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [catError, setCatError] = useState('')

  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const [menuData, settings] = await Promise.all([getAdminMenu(), getSettings()])
    setItems(menuData.items || [])
    setCategories(menuData.categories || [])
    setCurrency(settings.currency || 'INR')
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.categoryId !== categoryFilter && item.category !== categoryFilter) {
        return false
      }
      if (dietaryFilter !== 'ALL' && getItemDietary(item) !== dietaryFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      )
    })
  }, [items, search, categoryFilter, dietaryFilter])

  function openAdd() {
    setEditingItem(null)
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?._id || '' })
    setItemModalOpen(true)
  }

  function openEdit(item) {
    setEditingItem(item)
    setForm({
      name: item.name || '',
      categoryId: item.categoryId || categories[0]?._id || '',
      price: item.price ?? '',
      prepTime: item.prepTime ?? 15,
      description: item.description || '',
      dietaryType: getItemDietary(item),
      image: item.image || '',
      isAvailable: item.isAvailable !== false,
    })
    setItemModalOpen(true)
  }

  function handleImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  async function handleSaveItem(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    const payload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      price: Math.max(0, Number(form.price) || 0),
      prepTime: Math.max(1, Number(form.prepTime) || 15),
      description: form.description.trim(),
      dietaryType: form.dietaryType,
      image: form.image,
      isAvailable: form.isAvailable,
    }
    if (editingItem) {
      await updateMenuItem(editingItem._id, payload)
      showToast(`Updated "${payload.name}"`)
    } else {
      await createMenuItem(payload)
      showToast(`Added "${payload.name}" to menu`)
    }
    setItemModalOpen(false)
    await load()
    notifyAdminUpdated()
  }

  async function handleToggleAvailable(item, next) {
    const updated = await updateMenuItem(item._id, { isAvailable: next })
    setItems((prev) => prev.map((m) => (m._id === item._id ? updated : m)))
    notifyAdminUpdated()
    showToast(`${item.name} marked ${next ? 'Available' : 'Out of Stock'}`)
  }

  async function handleDeleteItem() {
    if (!deleteTarget) return
    await deleteMenuItem(deleteTarget._id)
    setItems((prev) => prev.filter((m) => m._id !== deleteTarget._id))
    notifyAdminUpdated()
    showToast(`Deleted "${deleteTarget.name}"`)
  }

  async function handleAddCategory(e) {
    e.preventDefault()
    setCatError('')
    try {
      await createCategory({ name: newCatName })
      setNewCatName('')
      await load()
      showToast('Category added')
    } catch (err) {
      setCatError(err.message)
    }
  }

  async function handleToggleCategory(cat, next) {
    await updateCategory(cat._id, { isActive: next })
    await load()
  }

  async function handleDeleteCategory(cat) {
    await deleteCategory(cat._id)
    await load()
    showToast(`Removed category "${cat.name}"`)
  }

  return (
    <AdminLayout
      title="Menu Management"
      subtitle="Add dishes, manage categories, upload photos, and toggle live availability"
    >
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`${inputClass} sm:w-52`}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={dietaryFilter}
            onChange={(e) => setDietaryFilter(e.target.value)}
            className={`${inputClass} sm:w-36`}
          >
            <option value="ALL">All Types</option>
            <option value="veg">Veg only</option>
            <option value="non-veg">Non-Veg only</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
            <FolderPlus className="h-4 w-4" />
            Categories
          </Button>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add Dish
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No dishes found"
            description="Add a new dish or adjust your filters."
            action={
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Dish
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                  <th className="px-5 py-3 font-semibold">Dish</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Prep Time</th>
                  <th className="px-4 py-3 font-semibold">Stock Status</th>
                  <th className="px-4 py-3 font-semibold">Available</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => {
                  const dietary = getItemDietary(item)
                  const available = item.isAvailable !== false
                  return (
                    <tr
                      key={item._id}
                      className={`hover:bg-surface-soft/50 transition ${!available ? 'opacity-75' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-11 w-11 rounded-xl object-cover border border-line shrink-0"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-xl bg-surface-alt border border-line flex items-center justify-center text-gold shrink-0">
                              <UtensilsCrossed className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <DietaryMark type={dietary} />
                              <span className="font-semibold text-ink truncate">{item.name}</span>
                            </div>
                            {item.description && (
                              <p className="text-xs text-ink-muted truncate max-w-xs mt-0.5">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">{item.category}</td>
                      <td className="px-4 py-3.5 font-semibold text-ink">
                        {formatMoney(item.price, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <Clock className="h-3.5 w-3.5 text-gold" />
                          {item.prepTime || 15} min
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={available ? 'green' : 'red'}>
                          {available ? 'In Stock' : 'Out of Stock'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <ToggleSwitch
                          checked={available}
                          onChange={(next) => handleToggleAvailable(item, next)}
                          label={`Toggle availability for ${item.name}`}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button size="sm" variant="secondary" onClick={() => openEdit(item)}>
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(item)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Dish Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'Edit Dish' : 'Add New Dish'}
        subtitle="Changes immediately reflect on the customer QR menu"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="flex items-center gap-4">
            {form.image ? (
              <img
                src={form.image}
                alt="Preview"
                className="h-16 w-16 rounded-2xl object-cover border border-line-strong shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-surface-soft border border-dashed border-line-strong flex items-center justify-center text-gold shrink-0">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
            <div className="flex-1 space-y-1.5">
              <span className="text-xs font-semibold text-ink-secondary uppercase tracking-[0.06em]">
                Dish Image
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-xs text-ink-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-line-strong file:bg-surface-soft file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-alt cursor-pointer"
              />
            </div>
          </div>

          <Field label="Dish Name">
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Paneer Butter Masala"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Category">
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className={inputClass}
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Dietary Label">
              <select
                value={form.dietaryType}
                onChange={(e) => setForm((p) => ({ ...p, dietaryType: e.target.value }))}
                className={inputClass}
              >
                <option value="veg">Vegetarian</option>
                <option value="non-veg">Non-Vegetarian</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={`Price (${currency})`}>
              <input
                required
                min="0"
                step="1"
                type="number"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                placeholder="250"
                className={inputClass}
              />
            </Field>
            <Field label="Preparation Time (min)">
              <input
                required
                min="1"
                type="number"
                value={form.prepTime}
                onChange={(e) => setForm((p) => ({ ...p, prepTime: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short description of ingredients and serving style..."
              className={inputClass}
            />
          </Field>

          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-soft border border-line">
            <div>
              <div className="text-sm font-medium text-ink">Available for ordering</div>
              <div className="text-xs text-ink-muted">Turn off to show as Out of Stock</div>
            </div>
            <ToggleSwitch
              checked={form.isAvailable}
              onChange={(v) => setForm((p) => ({ ...p, isAvailable: v }))}
              label="Dish availability"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setItemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingItem ? 'Save Changes' : 'Add Dish'}</Button>
          </div>
        </form>
      </Modal>

      {/* Manage Categories Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Manage Categories"
        subtitle="Add, enable/disable, or remove menu categories"
      >
        <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name..."
            className={inputClass}
          />
          <Button type="submit" className="shrink-0">
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </form>
        {catError && <p className="text-xs text-nonveg mb-3">{catError}</p>}
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-soft border border-line"
            >
              <span className="text-sm font-medium text-ink truncate">{cat.name}</span>
              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={cat.isActive !== false}
                  onChange={(v) => handleToggleCategory(cat, v)}
                  label={`Toggle ${cat.name}`}
                />
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-nonveg hover:bg-surface cursor-pointer"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteItem}
        title="Delete Dish"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from the menu?`}
      />

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
