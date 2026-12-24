import { jsPDF } from 'jspdf'

export const ORDER_STATUS_OPTIONS = [
  { key: 'RECEIVED', label: 'New' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY', label: 'Ready' },
  { key: 'SERVED', label: 'Served' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
]

export const TABLE_STATUS_OPTIONS = [
  { key: 'available', label: 'Available' },
  { key: 'occupied', label: 'Occupied' },
  { key: 'reserved', label: 'Reserved' },
  { key: 'cleaning', label: 'Cleaning' },
]

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  PKR: 'Rs ',
}

export function formatMoney(amount, currency = 'INR') {
  const num = Number(amount)
  if (!Number.isFinite(num)) return `${CURRENCY_SYMBOLS[currency] || '₹'}0`
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(num)
  } catch {
    return `${CURRENCY_SYMBOLS[currency] || '₹'}${Math.round(num).toLocaleString()}`
  }
}

export function formatRelativeTime(iso) {
  if (!iso) return ''
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function formatDateTime(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function getOrderStatusMeta(status) {
  const map = {
    RECEIVED: { label: 'New', tone: 'gold' },
    ACCEPTED: { label: 'Accepted', tone: 'info' },
    PREPARING: { label: 'Preparing', tone: 'amber' },
    READY: { label: 'Ready', tone: 'green' },
    SERVED: { label: 'Served', tone: 'neutral' },
    COMPLETED: { label: 'Completed', tone: 'green' },
    CANCELLED: { label: 'Cancelled', tone: 'red' },
  }
  return map[status] || { label: status || 'Unknown', tone: 'neutral' }
}

export function getTableStatusMeta(status) {
  const map = {
    available: { label: 'Available', tone: 'green' },
    occupied: { label: 'Occupied', tone: 'gold' },
    reserved: { label: 'Reserved', tone: 'info' },
    cleaning: { label: 'Cleaning', tone: 'amber' },
  }
  return map[status] || { label: status || 'Available', tone: 'neutral' }
}

export function getItemDietary(item) {
  if (item?.dietaryType === 'veg' || item?.dietaryType === 'non-veg') {
    return item.dietaryType
  }
  const cat = (item?.category || '').toLowerCase()
  const name = (item?.name || '').toLowerCase()
  if (cat.includes('non veg') || cat === 'egg') return 'non-veg'
  if (name.includes('veg ') || name.includes('(veg') || name.includes('paneer')) return 'veg'
  if (['chicken', 'murgh', 'gosht', 'mutton', 'egg', 'fish', 'prawn', 'beef', 'lollipop'].some((k) => name.includes(k))) {
    return 'non-veg'
  }
  return 'veg'
}

export function downloadCsv(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '')
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
  }
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadQrPng(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function downloadQrPdf({ dataUrl, label, subLabel, url, hotelName = 'QuickServe Grand Hotel' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' })
  doc.setFillColor(250, 247, 241)
  doc.rect(0, 0, 148, 210, 'F')
  doc.setDrawColor(140, 102, 34)
  doc.setLineWidth(0.7)
  doc.roundedRect(10, 10, 128, 190, 4, 4)

  doc.setTextColor(140, 102, 34)
  doc.setFontSize(10)
  doc.text(hotelName.toUpperCase(), 74, 28, { align: 'center' })

  doc.setTextColor(31, 25, 18)
  doc.setFontSize(26)
  doc.text(label, 74, 46, { align: 'center' })

  if (subLabel) {
    doc.setTextColor(108, 94, 77)
    doc.setFontSize(10)
    doc.text(subLabel, 74, 54, { align: 'center' })
  }

  doc.setFillColor(255, 255, 255)
  doc.roundedRect(31, 64, 86, 86, 3, 3, 'F')
  doc.addImage(dataUrl, 'PNG', 36, 69, 76, 76)

  doc.setTextColor(31, 25, 18)
  doc.setFontSize(12)
  doc.text('Scan to view menu & order', 74, 165, { align: 'center' })

  doc.setTextColor(108, 94, 77)
  doc.setFontSize(7.5)
  doc.text(url, 74, 174, { align: 'center', maxWidth: 112 })

  const safeName = label.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  doc.save(`qr-${safeName}.pdf`)
}

export function printQrCard({ dataUrl, label, subLabel, url, hotelName = 'QuickServe Grand Hotel' }) {
  const win = window.open('', '_blank', 'width=480,height=640')
  if (!win) return
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Print QR - ${label}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#faf7f1; color:#1f1912; }
          .card { border:2px solid #8c6622; border-radius:20px; padding:36px 28px; text-align:center; background:#fff; max-width:340px; width:100%; }
          .hotel { font-size:11px; letter-spacing:0.22em; text-transform:uppercase; color:#8c6622; font-weight:700; margin-bottom:10px; }
          h1 { font-size:32px; margin:0 0 6px; font-family: Georgia, serif; }
          .sub { font-size:13px; color:#6c5e4d; margin-bottom:22px; }
          img { width:220px; height:220px; border:1px solid #e5d8c0; border-radius:12px; padding:10px; }
          .cta { margin-top:18px; font-size:15px; font-weight:600; }
          .url { margin-top:6px; font-size:10px; color:#6c5e4d; word-break:break-all; }
          @media print { body { background:#fff; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="hotel">${hotelName}</div>
          <h1>${label}</h1>
          <div class="sub">${subLabel || ''}</div>
          <img src="${dataUrl}" alt="${label} QR" />
          <div class="cta">Scan to view menu &amp; order</div>
          <div class="url">${url}</div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
    </html>
  `)
  win.document.close()
}

export function exportReportPdf({ title, subtitle, summaryRows, tableHeaders, tableRows }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  doc.setTextColor(140, 102, 34)
  doc.setFontSize(10)
  doc.text('QUICKSERVE ADMIN REPORT', 14, 18)

  doc.setTextColor(31, 25, 18)
  doc.setFontSize(20)
  doc.text(title, 14, 28)

  doc.setTextColor(108, 94, 77)
  doc.setFontSize(10)
  doc.text(subtitle, 14, 35)

  let y = 46
  doc.setDrawColor(140, 102, 34)
  doc.setLineWidth(0.4)
  doc.line(14, y - 4, 196, y - 4)

  doc.setFontSize(11)
  doc.setTextColor(31, 25, 18)
  for (const [k, v] of summaryRows) {
    doc.setFont(undefined, 'bold')
    doc.text(String(k), 14, y)
    doc.setFont(undefined, 'normal')
    doc.text(String(v), 90, y)
    y += 7
  }

  y += 6
  doc.setFillColor(243, 236, 224)
  doc.rect(14, y - 5, 182, 8, 'F')
  doc.setFontSize(9.5)
  doc.setFont(undefined, 'bold')
  const colWidth = 182 / tableHeaders.length
  tableHeaders.forEach((h, i) => {
    doc.text(String(h), 16 + i * colWidth, y)
  })
  y += 8
  doc.setFont(undefined, 'normal')
  for (const row of tableRows.slice(0, 28)) {
    if (y > 276) {
      doc.addPage()
      y = 20
    }
    row.forEach((cell, i) => {
      doc.text(String(cell ?? '').slice(0, 28), 16 + i * colWidth, y)
    })
    y += 6.5
  }

  doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`)
}
