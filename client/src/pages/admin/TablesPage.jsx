import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, QrCode, Table2, Trash2, Users } from 'lucide-react'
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
  createTable,
  deleteTable,
  getTables,
  updateTable,
} from '../../services/api.js'
import { getTableStatusMeta, TABLE_STATUS_OPTIONS } from './adminUtils.js'

const EMPTY_FORM = {
  tableNumber: '',
  capacity: 4,
  floor: 'Ground Floor',
  section: 'Main Dining',
  status: 'available',
}

export default function TablesPage() {
  const [tables, setTables] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const data = await getTables()
    setTables(data)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return tables
    return tables.filter((t) => t.status === statusFilter)
  }, [tables, statusFilter])

  function openAdd() {
    setEditing(null)
    setError('')
    const nextNum = tables.reduce((m, t) => Math.max(m, Number(t.tableNumber) || 0), 0) + 1
    setForm({ ...EMPTY_FORM, tableNumber: nextNum })
    setModalOpen(true)
  }

  function openEdit(table) {
    setEditing(table)
    setError('')
    setForm({
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      floor: table.floor || 'Ground Floor',
      section: table.section || 'Main Dining',
      status: table.status || 'available',
    })
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    try {
      if (editing) {
        await updateTable(editing._id, form)
        showToast(`Updated Table ${form.tableNumber}`)
      } else {
        await createTable(form)
        showToast(`Added Table ${form.tableNumber}`)
      }
      setModalOpen(false)
      await load()
      notifyAdminUpdated()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleStatusChange(table, status) {
    await updateTable(table._id, { status })
    setTables((prev) => prev.map((t) => (t._id === table._id ? { ...t, status } : t)))
    notifyAdminUpdated()
    showToast(`Table ${table.tableNumber} set to ${getTableStatusMeta(status).label}`)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await deleteTable(deleteTarget._id)
    showToast(`Deleted Table ${deleteTarget.tableNumber}`)
    await load()
    notifyAdminUpdated()
  }

  const countBy = (st) => tables.filter((t) => t.status === st).length

  return (
    <AdminLayout
      title="Table Management"
      subtitle="Configure seating capacity, floors, sections, and live table status"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Available" value={countBy('available')} icon={Table2} accent />
        <KpiCard label="Occupied" value={countBy('occupied')} icon={Table2} />
        <KpiCard label="Reserved" value={countBy('reserved')} icon={Table2} />
        <KpiCard label="Cleaning" value={countBy('cleaning')} icon={Table2} />
      </div>

      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
            }`}
          >
            All ({tables.length})
          </button>
          {TABLE_STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === opt.key
                  ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                  : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
              }`}
            >
              {opt.label} ({countBy(opt.key)})
            </button>
          ))}
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Table
        </Button>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Table2}
            title="No tables found"
            description="Add a table or switch the status filter."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {filtered.map((table) => {
            const meta = getTableStatusMeta(table.status)
            return (
              <Card key={table._id} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-3xl font-semibold text-ink leading-none">
                      Table {table.tableNumber}
                    </h3>
                    <p className="text-xs text-ink-muted mt-1.5">
                      {table.floor || 'Ground Floor'} · {table.section || 'Main Dining'}
                    </p>
                  </div>
                  <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-secondary bg-surface-soft rounded-xl px-3 py-2 border border-line">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gold" />
                    {table.capacity} seats
                  </span>
                  <code className="text-[0.68rem] text-gold-accent">{table.qrToken}</code>
                </div>

                <select
                  aria-label={`Status for Table ${table.tableNumber}`}
                  value={table.status}
                  onChange={(e) => handleStatusChange(table, e.target.value)}
                  className={inputClass}
                >
                  {TABLE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 pt-1">
                  <Link to="/admin/qr-codes" className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">
                      <QrCode className="h-3.5 w-3.5" />
                      QR
                    </Button>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(table)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(table)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Table ${editing.tableNumber}` : 'Add New Table'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <p className="text-xs text-nonveg">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Table Number">
              <input
                required
                min="1"
                type="number"
                value={form.tableNumber}
                onChange={(e) => setForm((p) => ({ ...p, tableNumber: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Seating Capacity">
              <input
                required
                min="1"
                type="number"
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Floor">
              <select
                value={form.floor}
                onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))}
                className={inputClass}
              >
                {['Ground Floor', 'First Floor', 'Second Floor', 'Rooftop'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field label="Section">
              <input
                type="text"
                value={form.section}
                onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                placeholder="e.g. Main Dining, Terrace"
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className={inputClass}
            >
              {TABLE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Table'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Table"
        message={`Delete Table ${deleteTarget?.tableNumber} and its linked QR code?`}
      />

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
