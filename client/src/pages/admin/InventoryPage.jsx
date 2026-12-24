import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  inputClass,
  KpiCard,
  Modal,
  StatusBadge,
  Toast,
} from './components/AdminUI.jsx'
import {
  adjustInventoryStock,
  createInventoryItem,
  deleteInventoryItem,
  getInventory,
  getSettings,
  updateInventoryItem,
} from '../../services/api.js'
import { formatDateTime, formatMoney } from './adminUtils.js'

const EMPTY_FORM = {
  name: '',
  category: 'Produce',
  quantity: 10,
  unit: 'kg',
  minThreshold: 5,
  costPerUnit: 100,
  supplier: '',
}

export default function InventoryPage() {
  const [items, setItems] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const [adjustTarget, setAdjustTarget] = useState(null)
  const [adjustType, setAdjustType] = useState('IN')
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustNote, setAdjustNote] = useState('')

  const [historyTarget, setHistoryTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const [inv, settings] = await Promise.all([getInventory(), getSettings()])
    setItems(inv)
    setCurrency(settings.currency || 'INR')
  }

  useEffect(() => {
    load()
  }, [])

  const lowStockCount = items.filter((i) => i.quantity > 0 && i.quantity <= i.minThreshold).length
  const outOfStockCount = items.filter((i) => i.quantity === 0).length
  const stockValue = items.reduce((s, i) => s + i.quantity * (i.costPerUnit || 0), 0)

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'LOW' && !(item.quantity > 0 && item.quantity <= item.minThreshold)) return false
      if (filter === 'OUT' && item.quantity !== 0) return false
      if (filter === 'OK' && item.quantity <= item.minThreshold) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.supplier || '').toLowerCase().includes(q)
      )
    })
  }, [items, search, filter])

  function openAdd() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  function openEdit(item) {
    setEditing(item)
    setForm({
      name: item.name,
      category: item.category || 'Pantry',
      quantity: item.quantity,
      unit: item.unit,
      minThreshold: item.minThreshold,
      costPerUnit: item.costPerUnit || 0,
      supplier: item.supplier || '',
    })
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    if (editing) {
      await updateInventoryItem(editing._id, form)
      showToast(`Updated "${form.name}"`)
    } else {
      await createInventoryItem(form)
      showToast(`Added "${form.name}"`)
    }
    setModalOpen(false)
    await load()
    notifyAdminUpdated()
  }

  function openAdjust(item, type) {
    setAdjustTarget(item)
    setAdjustType(type)
    setAdjustAmount('')
    setAdjustNote('')
  }

  async function handleAdjust(e) {
    e.preventDefault()
    if (!adjustTarget) return
    await adjustInventoryStock(adjustTarget._id, {
      type: adjustType,
      amount: Number(adjustAmount),
      note: adjustNote.trim(),
    })
    showToast(
      adjustType === 'IN'
        ? `Added ${adjustAmount} ${adjustTarget.unit} to ${adjustTarget.name}`
        : `Deducted ${adjustAmount} ${adjustTarget.unit} from ${adjustTarget.name}`,
    )
    setAdjustTarget(null)
    await load()
    notifyAdminUpdated()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await deleteInventoryItem(deleteTarget._id)
    showToast(`Deleted "${deleteTarget.name}"`)
    await load()
    notifyAdminUpdated()
  }

  return (
    <AdminLayout
      title="Inventory Management"
      subtitle="Track ingredients, stock-in / stock-out logs, and low-stock alerts"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Ingredients" value={items.length} icon={Package} />
        <KpiCard label="Low-Stock Alerts" value={lowStockCount} hint="At or below threshold" icon={AlertTriangle} />
        <KpiCard label="Out of Stock" value={outOfStockCount} hint="Needs urgent restock" icon={AlertTriangle} />
        <KpiCard label="Est. Stock Value" value={formatMoney(stockValue, currency)} icon={Package} accent />
      </div>

      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ingredients or suppliers..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'LOW', label: `Low Stock (${lowStockCount})` },
              { key: 'OUT', label: `Out (${outOfStockCount})` },
              { key: 'OK', label: 'Healthy' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  filter === tab.key
                    ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                    : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Ingredient
        </Button>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No ingredients match"
            description="Try a different filter or add a new ingredient."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                  <th className="px-5 py-3 font-semibold">Ingredient</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Current Stock</th>
                  <th className="px-4 py-3 font-semibold">Min Threshold</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Stock In / Out</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => {
                  const status =
                    item.quantity === 0
                      ? { label: 'Out of Stock', tone: 'red' }
                      : item.quantity <= item.minThreshold
                      ? { label: 'Low Stock', tone: 'amber' }
                      : { label: 'In Stock', tone: 'green' }
                  return (
                    <tr key={item._id} className="hover:bg-surface-soft/50 transition">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-ink">{item.name}</div>
                        <div className="text-xs text-ink-muted">
                          {item.supplier || 'Direct purchase'} · {formatMoney(item.costPerUnit, currency)}/{item.unit}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">{item.category}</td>
                      <td className="px-4 py-3.5 font-semibold text-ink">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        {item.minThreshold} {item.unit}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant="secondary" onClick={() => openAdjust(item, 'IN')}>
                            <ArrowUpCircle className="h-3.5 w-3.5 text-veg" />
                            In
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => openAdjust(item, 'OUT')}>
                            <ArrowDownCircle className="h-3.5 w-3.5 text-nonveg" />
                            Out
                          </Button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setHistoryTarget(item)} title="Stock history">
                            <History className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => openEdit(item)}>
                            <Pencil className="h-3.5 w-3.5" />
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Ingredient' : 'Add Ingredient'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Ingredient Name">
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Basmati Rice"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className={inputClass}
              >
                {['Grains', 'Dairy', 'Meat', 'Produce', 'Spices', 'Pantry', 'Beverages'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Unit">
              <select
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                className={inputClass}
              >
                {['kg', 'g', 'L', 'ml', 'pcs', 'bundles'].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Quantity">
              <input
                required
                min="0"
                step="0.1"
                type="number"
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Min Threshold">
              <input
                required
                min="0"
                step="0.1"
                type="number"
                value={form.minThreshold}
                onChange={(e) => setForm((p) => ({ ...p, minThreshold: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label={`Cost / ${form.unit}`}>
              <input
                min="0"
                step="1"
                type="number"
                value={form.costPerUnit}
                onChange={(e) => setForm((p) => ({ ...p, costPerUnit: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Supplier">
            <input
              type="text"
              value={form.supplier}
              onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))}
              placeholder="Optional supplier name"
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Add Ingredient'}</Button>
          </div>
        </form>
      </Modal>

      {/* Stock In / Out Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustType === 'IN' ? 'Stock In (Add)' : 'Stock Out (Consume)'}
        subtitle={adjustTarget ? `${adjustTarget.name} · Currently ${adjustTarget.quantity} ${adjustTarget.unit}` : ''}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <Field label={`Amount (${adjustTarget?.unit || ''})`}>
            <input
              required
              min="0.1"
              step="0.1"
              type="number"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              placeholder="Enter quantity"
              className={inputClass}
            />
          </Field>
          <Field label="Note">
            <input
              type="text"
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              placeholder={adjustType === 'IN' ? 'e.g. Morning delivery' : 'e.g. Dinner prep'}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit">{adjustType === 'IN' ? 'Add Stock' : 'Deduct Stock'}</Button>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={historyTarget ? `${historyTarget.name} — Stock Log` : ''}
        maxWidth="max-w-md"
      >
        <div className="space-y-2.5">
          {!historyTarget?.history?.length ? (
            <p className="text-sm text-ink-muted">No stock movement history yet.</p>
          ) : (
            historyTarget.history.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-soft border border-line text-sm"
              >
                <div>
                  <div className="font-medium text-ink">{h.note}</div>
                  <div className="text-xs text-ink-muted">{formatDateTime(h.date)}</div>
                </div>
                <StatusBadge tone={h.type === 'IN' ? 'green' : 'red'}>
                  {h.type === 'IN' ? '+' : '-'}{h.amount} {historyTarget.unit}
                </StatusBadge>
              </div>
            ))
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Ingredient"
        message={`Remove "${deleteTarget?.name}" from inventory?`}
      />

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
