import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  Check,
  Clock,
  IndianRupee,
  PartyPopper,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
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
  createHall,
  createHallBooking,
  deleteHallBooking,
  getHallsData,
  getSettings,
  updateHall,
  updateHallBooking,
} from '../../services/api.js'
import { formatMoney } from './adminUtils.js'

const TIME_SLOTS = [
  'Morning (09:00 AM – 01:00 PM)',
  'Afternoon (12:00 PM – 04:00 PM)',
  'Evening (06:00 PM – 10:00 PM)',
  'Full Day (10:00 AM – 09:00 PM)',
]

const STATUS_META = {
  PENDING: { label: 'Pending', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', tone: 'green' },
  COMPLETED: { label: 'Completed', tone: 'gold' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
}

const EMPTY_BOOKING = {
  hallId: '',
  customerName: '',
  phone: '',
  eventType: 'Birthday Party',
  eventDate: new Date().toISOString().slice(0, 10),
  timeSlot: TIME_SLOTS[2],
  guestCount: 30,
  totalAmount: 15000,
  advancePaid: 5000,
  status: 'PENDING',
  notes: '',
}

const EMPTY_HALL = {
  name: '',
  capacity: 60,
  pricePerSlot: 8000,
  floor: 'First Floor',
  description: '',
  amenities: 'Air Conditioned, Sound System, Custom Catering',
  status: 'available',
}

export default function HallsPage() {
  const [halls, setHalls] = useState([])
  const [bookings, setBookings] = useState([])
  const [eventTypes, setEventTypes] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [bookingModalOpen, setBookingModalOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState(null)
  const [bookingForm, setBookingForm] = useState(EMPTY_BOOKING)

  const [hallModalOpen, setHallModalOpen] = useState(false)
  const [editingHall, setEditingHall] = useState(null)
  const [hallForm, setHallForm] = useState(EMPTY_HALL)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const [data, settings] = await Promise.all([getHallsData(), getSettings()])
    setHalls(data.halls)
    setBookings(data.bookings)
    setEventTypes(data.eventTypes)
    setCurrency(settings.currency || 'INR')
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const list = statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter)
    return [...list].sort((a, b) => a.eventDate.localeCompare(b.eventDate))
  }, [bookings, statusFilter])

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length
  const eventRevenue = bookings
    .filter((b) => b.status !== 'CANCELLED')
    .reduce((s, b) => s + (Number(b.totalAmount) || 0), 0)

  function openAddBooking(hallId) {
    setEditingBooking(null)
    const targetHall = halls.find((h) => h._id === hallId) || halls[0]
    setBookingForm({
      ...EMPTY_BOOKING,
      hallId: targetHall?._id || '',
      totalAmount: targetHall?.pricePerSlot || 8000,
    })
    setBookingModalOpen(true)
  }

  function openEditBooking(b) {
    setEditingBooking(b)
    setBookingForm({
      hallId: b.hallId,
      customerName: b.customerName,
      phone: b.phone || '',
      eventType: b.eventType,
      eventDate: b.eventDate,
      timeSlot: b.timeSlot,
      guestCount: b.guestCount,
      totalAmount: b.totalAmount,
      advancePaid: b.advancePaid,
      status: b.status,
      notes: b.notes || '',
    })
    setBookingModalOpen(true)
  }

  async function handleSaveBooking(e) {
    e.preventDefault()
    if (!bookingForm.customerName.trim()) return
    if (editingBooking) {
      await updateHallBooking(editingBooking._id, bookingForm)
      showToast(`Updated booking for ${bookingForm.customerName}`)
    } else {
      await createHallBooking(bookingForm)
      showToast(`Booked ${bookingForm.eventType} for ${bookingForm.customerName}`)
    }
    setBookingModalOpen(false)
    await load()
    notifyAdminUpdated()
  }

  async function handleBookingStatus(booking, status) {
    await updateHallBooking(booking._id, { status })
    setBookings((prev) => prev.map((b) => (b._id === booking._id ? { ...b, status } : b)))
    notifyAdminUpdated()
    showToast(`Booking for ${booking.customerName} marked ${STATUS_META[status]?.label || status}`)
  }

  async function handleDeleteBooking() {
    if (!deleteTarget) return
    await deleteHallBooking(deleteTarget._id)
    showToast(`Deleted booking for ${deleteTarget.customerName}`)
    await load()
    notifyAdminUpdated()
  }

  function openEditHall(hall) {
    setEditingHall(hall)
    setHallForm({
      name: hall.name,
      capacity: hall.capacity,
      pricePerSlot: hall.pricePerSlot,
      floor: hall.floor || 'First Floor',
      description: hall.description || '',
      amenities: (hall.amenities || []).join(', '),
      status: hall.status || 'available',
    })
    setHallModalOpen(true)
  }

  function openAddHall() {
    setEditingHall(null)
    setHallForm(EMPTY_HALL)
    setHallModalOpen(true)
  }

  async function handleSaveHall(e) {
    e.preventDefault()
    const payload = {
      ...hallForm,
      amenities: hallForm.amenities
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
    }
    if (editingHall) {
      await updateHall(editingHall._id, payload)
      showToast(`Updated ${payload.name}`)
    } else {
      await createHall(payload)
      showToast(`Added ${payload.name}`)
    }
    setHallModalOpen(false)
    await load()
  }

  return (
    <AdminLayout
      title="Party Hall"
      subtitle="Manage your private hall for birthday parties, kitty parties, small ceremonies & functions"
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Bookings" value={bookings.length} icon={Calendar} accent />
        <KpiCard label="Confirmed Events" value={confirmedCount} icon={Check} />
        <KpiCard label="Pending Requests" value={pendingCount} icon={Clock} />
        <KpiCard label="Expected Revenue" value={formatMoney(eventRevenue, currency)} icon={IndianRupee} accent />
      </div>

      {/* Hall Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold text-ink">Event Space</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={openAddHall}>
            <Plus className="h-3.5 w-3.5" />
            Add Hall
          </Button>
          <Button size="sm" onClick={() => openAddBooking()}>
            <PartyPopper className="h-3.5 w-3.5" />
            New Booking
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {halls.map((hall) => (
          <Card key={hall._id} className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-gold" />
                  <h3 className="font-display text-2xl font-semibold text-ink">{hall.name}</h3>
                </div>
                <p className="text-xs text-ink-muted mt-0.5">{hall.floor}</p>
              </div>
              <StatusBadge tone={hall.status === 'available' ? 'green' : 'amber'}>
                {hall.status === 'available' ? 'Available' : 'Maintenance'}
              </StatusBadge>
            </div>

            {hall.description && (
              <p className="text-sm text-ink-secondary">{hall.description}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-surface-soft border border-line text-sm">
              <div className="flex items-center gap-2 text-ink-secondary">
                <Users className="h-4 w-4 text-gold shrink-0" />
                <span>Up to <strong className="text-ink">{hall.capacity} guests</strong></span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary">
                <IndianRupee className="h-4 w-4 text-gold shrink-0" />
                <span><strong className="text-ink">{formatMoney(hall.pricePerSlot, currency)}</strong> / slot</span>
              </div>
            </div>

            {hall.amenities?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {hall.amenities.map((a) => (
                  <span
                    key={a}
                    className="px-2.5 py-1 rounded-full text-[0.7rem] font-medium bg-gold-soft text-gold-accent border border-line"
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-line">
              <Button variant="secondary" size="sm" onClick={() => openEditHall(hall)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit Hall
              </Button>
              <Button size="sm" onClick={() => openAddBooking(hall._id)}>
                <Plus className="h-3.5 w-3.5" />
                Book Hall
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Event Bookings */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-line flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Event Bookings</h2>
            <p className="text-xs text-ink-muted">Birthday parties, kitty parties, ceremonies &amp; private functions</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${statusFilter === st
                  ? 'bg-gold-btn text-gold-btn-ink border-gold-btn'
                  : 'bg-surface-soft text-ink-secondary border-line hover:border-line-strong'
                  }`}
              >
                {st === 'ALL' ? `All (${bookings.length})` : STATUS_META[st].label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={PartyPopper}
            title="No hall bookings yet"
            description="Create a booking for a birthday party, kitty party, or small function."
            action={
              <Button onClick={() => openAddBooking()}>
                <Plus className="h-4 w-4" />
                New Booking
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.06em] text-ink-muted bg-surface-soft border-b border-line">
                  <th className="px-5 py-3 font-semibold">Guest / Host</th>
                  <th className="px-4 py-3 font-semibold">Event Type</th>
                  <th className="px-4 py-3 font-semibold">Date &amp; Slot</th>
                  <th className="px-4 py-3 font-semibold">Guests</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((b) => {
                  const meta = STATUS_META[b.status] || STATUS_META.PENDING
                  const balance = Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.advancePaid) || 0))
                  return (
                    <tr key={b._id} className="hover:bg-surface-soft/50 transition">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-ink">{b.customerName}</div>
                        <div className="text-xs text-ink-muted">{b.phone}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone="gold">{b.eventType}</StatusBadge>
                        {b.notes && (
                          <div className="text-xs text-ink-muted mt-1 max-w-[200px] truncate">{b.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-ink">{b.eventDate}</div>
                        <div className="text-xs text-ink-muted">{b.timeSlot}</div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">{b.guestCount}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-ink">{formatMoney(b.totalAmount, currency)}</div>
                        <div className="text-xs text-ink-muted">
                          Adv: {formatMoney(b.advancePaid, currency)} · Due: {formatMoney(balance, currency)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === 'PENDING' && (
                            <>
                              <Button size="sm" onClick={() => handleBookingStatus(b, 'CONFIRMED')} title="Confirm">
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="danger" onClick={() => handleBookingStatus(b, 'CANCELLED')} title="Cancel">
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="secondary" onClick={() => openEditBooking(b)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(b)}>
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

      {/* Add / Edit Booking Modal */}
      <Modal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={editingBooking ? 'Edit Hall Booking' : 'New Hall Booking'}
        subtitle="Reserve the hall for a party, ceremony, or function"
      >
        <form onSubmit={handleSaveBooking} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Host / Customer Name">
              <input
                required
                type="text"
                value={bookingForm.customerName}
                onChange={(e) => setBookingForm((p) => ({ ...p, customerName: e.target.value }))}
                placeholder="e.g. Sneha Kulkarni"
                className={inputClass}
              />
            </Field>
            <Field label="Phone">
              <input
                type="tel"
                value={bookingForm.phone}
                onChange={(e) => setBookingForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98204 XXXXX"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Hall">
              <select
                value={bookingForm.hallId}
                onChange={(e) => setBookingForm((p) => ({ ...p, hallId: e.target.value }))}
                className={inputClass}
              >
                {halls.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} (max {h.capacity})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Event Type">
              <select
                value={bookingForm.eventType}
                onChange={(e) => setBookingForm((p) => ({ ...p, eventType: e.target.value }))}
                className={inputClass}
              >
                {eventTypes.map((et) => (
                  <option key={et} value={et}>{et}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Event Date">
              <input
                required
                type="date"
                value={bookingForm.eventDate}
                onChange={(e) => setBookingForm((p) => ({ ...p, eventDate: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Time Slot">
              <select
                value={bookingForm.timeSlot}
                onChange={(e) => setBookingForm((p) => ({ ...p, timeSlot: e.target.value }))}
                className={inputClass}
              >
                {TIME_SLOTS.map((sl) => (
                  <option key={sl} value={sl}>{sl}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Guests">
              <input
                required
                min="1"
                type="number"
                value={bookingForm.guestCount}
                onChange={(e) => setBookingForm((p) => ({ ...p, guestCount: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label={`Total (${currency})`}>
              <input
                required
                min="0"
                type="number"
                value={bookingForm.totalAmount}
                onChange={(e) => setBookingForm((p) => ({ ...p, totalAmount: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label={`Advance (${currency})`}>
              <input
                min="0"
                type="number"
                value={bookingForm.advancePaid}
                onChange={(e) => setBookingForm((p) => ({ ...p, advancePaid: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Status">
            <select
              value={bookingForm.status}
              onChange={(e) => setBookingForm((p) => ({ ...p, status: e.target.value }))}
              className={inputClass}
            >
              {Object.entries(STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>

          <Field label="Food / Decoration Notes">
            <textarea
              rows={2}
              value={bookingForm.notes}
              onChange={(e) => setBookingForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Catering preferences, cake table, floral backdrop..."
              className={inputClass}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBookingModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingBooking ? 'Save Changes' : 'Confirm Booking'}</Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Hall Modal */}
      <Modal
        open={hallModalOpen}
        onClose={() => setHallModalOpen(false)}
        title={editingHall ? 'Edit Hall Details' : 'Add Party Hall'}
      >
        <form onSubmit={handleSaveHall} className="space-y-4">
          <Field label="Hall Name">
            <input
              required
              type="text"
              value={hallForm.name}
              onChange={(e) => setHallForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Celebration Hall"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Capacity">
              <input
                required
                min="1"
                type="number"
                value={hallForm.capacity}
                onChange={(e) => setHallForm((p) => ({ ...p, capacity: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label={`Rate (${currency})`}>
              <input
                required
                min="0"
                type="number"
                value={hallForm.pricePerSlot}
                onChange={(e) => setHallForm((p) => ({ ...p, pricePerSlot: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Status">
              <select
                value={hallForm.status}
                onChange={(e) => setHallForm((p) => ({ ...p, status: e.target.value }))}
                className={inputClass}
              >
                <option value="available">Available</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </Field>
          </div>
          <Field label="Floor / Location">
            <input
              type="text"
              value={hallForm.floor}
              onChange={(e) => setHallForm((p) => ({ ...p, floor: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Amenities (comma separated)">
            <input
              type="text"
              value={hallForm.amenities}
              onChange={(e) => setHallForm((p) => ({ ...p, amenities: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Description">
            <textarea
              rows={2}
              value={hallForm.description}
              onChange={(e) => setHallForm((p) => ({ ...p, description: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setHallModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingHall ? 'Save Hall' : 'Add Hall'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBooking}
        title="Delete Booking"
        message={`Delete the ${deleteTarget?.eventType} booking for ${deleteTarget?.customerName}?`}
      />

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}

