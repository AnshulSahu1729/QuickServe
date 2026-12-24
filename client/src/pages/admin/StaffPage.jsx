import { useEffect, useMemo, useState } from 'react'
import {
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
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
import {
  createStaff,
  deleteStaff,
  getStaff,
  updateRolePermissions,
  updateStaff,
} from '../../services/api.js'

const PERM_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'orders', label: 'Orders' },
  { key: 'menu', label: 'Menu' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'tables', label: 'Tables' },
  { key: 'halls', label: 'Party Hall' },
  { key: 'qrCodes', label: 'QR Codes' },
  { key: 'staff', label: 'Staff' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
]

const EMPTY_FORM = {
  name: '',
  role: 'Waiter',
  email: '',
  phone: '',
  shift: 'Morning (09:00 – 17:00)',
  isActive: true,
  onShift: true,
}

export default function StaffPage() {
  const [staff, setStaff] = useState([])
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState({})
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('members')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const data = await getStaff()
    setStaff(data.staff)
    setRoles(data.roles)
    setPermissions(data.permissions)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    return staff.filter((s) => {
      if (roleFilter !== 'ALL' && s.role !== roleFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q)
      )
    })
  }, [staff, roleFilter, search])

  function openAdd() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  function openEdit(member) {
    setEditing(member)
    setForm({
      name: member.name,
      role: member.role,
      email: member.email,
      phone: member.phone,
      shift: member.shift,
      isActive: member.isActive,
      onShift: member.onShift,
    })
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    if (editing) {
      await updateStaff(editing._id, form)
      showToast(`Updated ${form.name}`)
    } else {
      await createStaff(form)
      showToast(`Added ${form.name}`)
    }
    setModalOpen(false)
    await load()
    notifyAdminUpdated()
  }

  async function handleToggle(member, key, val) {
    const updated = await updateStaff(member._id, { [key]: val })
    setStaff((prev) => prev.map((s) => (s._id === member._id ? updated : s)))
    notifyAdminUpdated()
    showToast(
      key === 'isActive'
        ? `${member.name}'s account ${val ? 'enabled' : 'disabled'}`
        : `${member.name} marked ${val ? 'On Shift' : 'Off Shift'}`,
    )
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await deleteStaff(deleteTarget._id)
    showToast(`Removed ${deleteTarget.name}`)
    await load()
    notifyAdminUpdated()
  }

  async function handlePermissionToggle(role, moduleKey, allowed) {
    const next = await updateRolePermissions(role, moduleKey, allowed)
    setPermissions(next)
    showToast(`Updated ${role} permission for ${moduleKey}`)
  }

  return (
    <AdminLayout
      title="Staff Management"
      subtitle="Manage team profiles, shifts, roles, account status, and permissions"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-surface border border-line luxury-shadow">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${activeTab === 'members'
              ? 'bg-gold-btn text-gold-btn-ink'
              : 'text-ink-secondary hover:text-ink'
              }`}
          >
            <Users className="h-3.5 w-3.5" />
            Staff Directory ({staff.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${activeTab === 'permissions'
              ? 'bg-gold-btn text-gold-btn-ink'
              : 'text-ink-secondary hover:text-ink'
              }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Role Permissions
          </button>
        </div>

        {activeTab === 'members' && (
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add Staff Member
          </Button>
        )}
      </div>

      {activeTab === 'members' ? (
        <>
          <Card className="p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff by name, email, or role..."
                className={`${inputClass} pl-9`}
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={`${inputClass} md:w-52`}
            >
              <option value="ALL">All Roles</option>
              {roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </Card>

          <Card className="overflow-hidden">
            {filtered.length === 0 ? (
              <EmptyState icon={Users} title="No staff found" description="Add a team member or change your filter." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                      <th className="px-5 py-3 font-semibold">Member</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Shift</th>
                      <th className="px-4 py-3 font-semibold">On Shift</th>
                      <th className="px-4 py-3 font-semibold">Account</th>
                      <th className="px-5 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((m) => (
                      <tr key={m._id} className={`hover:bg-surface-soft/50 transition ${!m.isActive ? 'opacity-65' : ''}`}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-gold-soft border border-line-strong flex items-center justify-center text-xs font-semibold text-gold-accent shrink-0">
                              {m.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-ink">{m.name}</div>
                              <div className="text-xs text-ink-muted">{m.email} · {m.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone={m.role === 'Owner' || m.role === 'Admin' ? 'gold' : 'neutral'}>
                            {m.role}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary text-xs">{m.shift}</td>
                        <td className="px-4 py-3.5">
                          <ToggleSwitch
                            checked={m.onShift && m.isActive}
                            disabled={!m.isActive}
                            onChange={(v) => handleToggle(m, 'onShift', v)}
                            label={`Shift status for ${m.name}`}
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <ToggleSwitch
                              checked={m.isActive}
                              onChange={(v) => handleToggle(m, 'isActive', v)}
                              label={`Account status for ${m.name}`}
                            />
                            <span className="text-xs text-ink-muted">
                              {m.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="secondary" onClick={() => openEdit(m)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => setDeleteTarget(m)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden">
          <div className="p-5 border-b border-line">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Role-Based Access Matrix
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Configure which admin modules each role can access (Owner always has full access).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                  <th className="px-4 py-3 font-semibold sticky left-0 bg-surface-soft">Role</th>
                  {PERM_MODULES.map((mod) => (
                    <th key={mod.key} className="px-3 py-3 font-semibold text-center whitespace-nowrap">
                      {mod.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {roles.map((role) => (
                  <tr key={role} className="hover:bg-surface-soft/50 transition">
                    <td className="px-4 py-3 font-semibold text-ink sticky left-0 bg-surface whitespace-nowrap">
                      {role}
                    </td>
                    {PERM_MODULES.map((mod) => {
                      const allowed = Boolean(permissions[role]?.[mod.key])
                      return (
                        <td key={mod.key} className="px-3 py-3 text-center">
                          <div className="flex justify-center">
                            <ToggleSwitch
                              checked={allowed}
                              disabled={role === 'Owner'}
                              onChange={(v) => handlePermissionToggle(role, mod.key, v)}
                              label={`${role} access to ${mod.label}`}
                            />
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Staff Member' : 'Add Staff Member'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Full Name">
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Role">
              <select
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className={inputClass}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Shift">
              <select
                value={form.shift}
                onChange={(e) => setForm((p) => ({ ...p, shift: e.target.value }))}
                className={inputClass}
              >
                {[
                  'Full Day (09:00 – 21:00)',
                  'Morning (08:00 – 16:00)',
                  'Morning (09:00 – 17:00)',
                  'Evening (13:00 – 21:00)',
                  'Evening (14:00 – 22:00)',
                  'Night (17:00 – 01:00)',
                ].map((sh) => (
                  <option key={sh} value={sh}>{sh}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Email">
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Phone">
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98201 XXXXX"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-soft border border-line">
            <span className="text-sm font-medium text-ink">Account enabled</span>
            <ToggleSwitch
              checked={form.isActive}
              onChange={(v) => setForm((p) => ({ ...p, isActive: v }))}
              label="Account enabled"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Add Member'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Staff Member"
        message={`Delete ${deleteTarget?.name} from your staff directory?`}
      />

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
