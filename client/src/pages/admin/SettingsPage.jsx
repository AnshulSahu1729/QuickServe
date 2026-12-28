import { useEffect, useState } from 'react'
import { Building2, ImagePlus, Save, Shield, Sliders, UtensilsCrossed } from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  Field,
  inputClass,
  Toast,
  ToggleSwitch,
} from './components/AdminUI.jsx'
import { changeStaffPassword, getSettings, updateSettings } from '../../services/api.js'

const TABS = [
  { key: 'hotel', label: 'Hotel & Restaurant', icon: Building2 },
  { key: 'billing', label: 'Currency & Taxes', icon: UtensilsCrossed },
  { key: 'profile', label: 'Admin Profile', icon: Shield },
  { key: 'preferences', label: 'Preferences', icon: Sliders },
]

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('hotel')
  const [form, setForm] = useState(null)
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [pwMessage, setPwMessage] = useState('')
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  useEffect(() => {
    getSettings().then(setForm)
  }, [])

  function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form) return
    const saved = await updateSettings({
      ...form,
      taxRate: Math.max(0, Number(form.taxRate) || 0),
      serviceChargeRate: Math.max(0, Number(form.serviceChargeRate) || 0),
    })
    setForm(saved)
    notifyAdminUpdated()
    showToast('Settings saved successfully')
  }

  async function handlePasswordChange(e) {
    e.preventDefault()
    if (!passwords.current) {
      setPwMessage('Please enter your current password.')
      return
    }
    if (!passwords.next || passwords.next.length < 6) {
      setPwMessage('New password must be at least 6 characters.')
      return
    }
    if (passwords.next !== passwords.confirm) {
      setPwMessage('Passwords do not match.')
      return
    }
    try {
      await changeStaffPassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      })
      setPasswords({ current: '', next: '', confirm: '' })
      setPwMessage('')
      showToast('Password updated successfully')
    } catch (err) {
      setPwMessage(err.message || 'Failed to update password.')
    }
  }

  if (!form) {
    return (
      <AdminLayout title="Settings">
        <div className="h-64 rounded-2xl bg-surface border border-line animate-pulse" />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout
      title="Settings"
      subtitle="Configure hotel branding, restaurant details, taxes, admin account, and preferences"
    >
      <div className="flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              activeTab === key
                ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                : 'bg-surface text-ink-secondary border-line hover:border-line-strong'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave}>
        {activeTab === 'hotel' && (
          <Card className="p-6 space-y-5 max-w-3xl">
            <div className="flex items-center gap-4">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Hotel logo"
                  className="h-16 w-16 rounded-2xl object-cover border border-line-strong"
                />
              ) : (
                <div className="h-16 w-16 rounded-2xl bg-surface-soft border border-dashed border-line-strong flex items-center justify-center text-gold">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                  Hotel Logo
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="text-xs text-ink-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-line-strong file:bg-surface-soft file:text-xs file:font-semibold file:text-ink cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Hotel Name">
                <input
                  type="text"
                  value={form.hotelName}
                  onChange={(e) => setForm((p) => ({ ...p, hotelName: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Tagline">
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Address">
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Contact Phone">
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 22409 XXXXX"
                  className={inputClass}
                />
              </Field>
              <Field label="Contact Email">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Restaurant Name">
                <input
                  type="text"
                  value={form.restaurantName}
                  onChange={(e) => setForm((p) => ({ ...p, restaurantName: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Opening Hours">
                <input
                  type="text"
                  value={form.restaurantHours}
                  onChange={(e) => setForm((p) => ({ ...p, restaurantHours: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Guest WiFi Network">
                <input
                  type="text"
                  value={form.wifiName}
                  onChange={(e) => setForm((p) => ({ ...p, wifiName: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Hotel Details
              </Button>
            </div>
          </Card>
        )}

        {activeTab === 'billing' && (
          <Card className="p-6 space-y-5 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Currency">
                <select
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                  className={inputClass}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="PKR">PKR (Rs)</option>
                </select>
              </Field>
              <Field label="Tax Rate (GST %)">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={form.taxRate}
                  onChange={(e) => setForm((p) => ({ ...p, taxRate: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Service Charge (%)">
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  value={form.serviceChargeRate}
                  onChange={(e) => setForm((p) => ({ ...p, serviceChargeRate: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>
            <p className="text-xs text-ink-muted">
              Changing currency updates price display across all Admin Panel pages, charts, and PDF exports.
            </p>
            <div className="flex justify-end pt-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Billing Settings
              </Button>
            </div>
          </Card>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-2xl">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-ink">Admin Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full Name">
                  <input
                    type="text"
                    value={form.adminName}
                    onChange={(e) => setForm((p) => ({ ...p, adminName: e.target.value }))}
                    className={inputClass}
                  />
                </Field>
                <Field label="Phone">
                  <input
                    type="tel"
                    value={form.adminPhone}
                    onChange={(e) => setForm((p) => ({ ...p, adminPhone: e.target.value }))}
                    placeholder="+91 98201 XXXXX"
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Email">
                <input
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) => setForm((p) => ({ ...p, adminEmail: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <div className="flex justify-end pt-2">
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Save Profile
                </Button>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'preferences' && (
          <Card className="p-6 space-y-5 max-w-2xl">
            <h2 className="font-display text-2xl font-semibold text-ink">System Preferences</h2>
            <div className="space-y-4">
              {[
                { key: 'autoAcceptOrders', label: 'Auto-accept new orders', desc: 'Automatically move incoming orders to Accepted' },
                { key: 'soundAlerts', label: 'Sound alerts in kitchen', desc: 'Play chime when new order arrives (live mode)' },
                { key: 'showUnavailableOnMenu', label: 'Show out-of-stock dishes', desc: 'Display disabled dishes with an Out of Stock badge' },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-4 py-2 border-b border-line last:border-b-0">
                  <div>
                    <div className="text-sm font-medium text-ink">{row.label}</div>
                    <div className="text-xs text-ink-muted">{row.desc}</div>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(form[row.key])}
                    onChange={(v) => setForm((p) => ({ ...p, [row.key]: v }))}
                    label={row.label}
                  />
                </div>
              ))}
              <Field label="Date Format">
                <select
                  value={form.dateFormat}
                  onChange={(e) => setForm((p) => ({ ...p, dateFormat: e.target.value }))}
                  className={`${inputClass} sm:w-56`}
                >
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </Field>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Preferences
              </Button>
            </div>
          </Card>
        )}
      </form>

      {activeTab === 'profile' && (
        <Card className="p-6 max-w-2xl">
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-ink">Change Password</h2>
            <Field label="Current Password">
              <input
                type="password"
                value={passwords.current}
                onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="New Password">
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Confirm Password">
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>
            {pwMessage && <p className="text-xs text-nonveg">{pwMessage}</p>}
            <div className="flex justify-end">
              <Button type="submit" variant="secondary">
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
