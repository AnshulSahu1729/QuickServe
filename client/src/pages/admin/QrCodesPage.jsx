import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import {
  Copy,
  Download,
  FileDown,
  Printer,
  QrCode,
  RefreshCw,
  Table2,
} from 'lucide-react'
import AdminLayout, { notifyAdminUpdated } from './components/AdminLayout.jsx'
import {
  Button,
  Card,
  EmptyState,
  Modal,
  StatusBadge,
  Toast,
  ToggleSwitch,
} from './components/AdminUI.jsx'
import {
  getQrCodes,
  getSettings,
  regenerateQrToken,
  toggleQrActive,
} from '../../services/api.js'
import {
  downloadQrPdf,
  downloadQrPng,
  printQrCard,
} from './adminUtils.js'

export default function QrCodesPage() {
  const [qrCodes, setQrCodes] = useState([])
  const [qrImages, setQrImages] = useState({})
  const [hotelName, setHotelName] = useState('QuickServe')
  const [filter, setFilter] = useState('ALL')
  const [previewItem, setPreviewItem] = useState(null)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function load() {
    const [list, settings] = await Promise.all([getQrCodes(), getSettings()])
    setQrCodes(list)
    setHotelName(settings.restaurantName || settings.hotelName || 'QuickServe')

    const entries = await Promise.all(
      list.map(async (qr) => {
        const dataUrl = await QRCode.toDataURL(qr.url, {
          width: 420,
          margin: 2,
          color: { dark: '#1f1912', light: '#ffffff' },
        })
        return [qr._id, dataUrl]
      }),
    )
    setQrImages(Object.fromEntries(entries))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (filter === 'ACTIVE') return qrCodes.filter((q) => q.isActive)
    if (filter === 'INACTIVE') return qrCodes.filter((q) => !q.isActive)
    return qrCodes
  }, [qrCodes, filter])

  async function handleToggle(qr, next) {
    await toggleQrActive(qr.targetId, next)
    setQrCodes((prev) => prev.map((q) => (q._id === qr._id ? { ...q, isActive: next } : q)))
    showToast(`${qr.label} QR ${next ? 'activated' : 'deactivated'}`)
  }

  async function handleRegenerate(qr) {
    await regenerateQrToken(qr.targetId)
    await load()
    notifyAdminUpdated()
    showToast(`Regenerated unique QR token for ${qr.label}`)
  }

  async function handleCopyUrl(url) {
    try {
      await navigator.clipboard.writeText(url)
      showToast('QR URL copied to clipboard')
    } catch {
      showToast('Copy failed — select URL manually')
    }
  }

  return (
    <AdminLayout
      title="QR Code Management"
      subtitle="Generate, download (PNG/PDF), print, activate, and regenerate table QR codes"
    >
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'ALL', label: `All Tables (${qrCodes.length})` },
            { key: 'ACTIVE', label: `Active (${qrCodes.filter((q) => q.isActive).length})` },
            { key: 'INACTIVE', label: `Inactive (${qrCodes.filter((q) => !q.isActive).length})` },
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
        <Link to="/admin/tables">
          <Button variant="secondary">
            <Table2 className="h-4 w-4" />
            Manage Tables
          </Button>
        </Link>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={QrCode}
            title="No table QR codes found"
            description="Add tables in Table Management to generate QR codes automatically."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((qr) => {
            const dataUrl = qrImages[qr._id]
            return (
              <Card key={qr._id} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl font-semibold text-ink truncate">
                      {qr.label}
                    </h3>
                    <p className="text-xs text-ink-muted mt-0.5 truncate">{qr.subLabel}</p>
                  </div>
                  <ToggleSwitch
                    checked={qr.isActive}
                    onChange={(next) => handleToggle(qr, next)}
                    label={`Activate ${qr.label} QR`}
                  />
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(qr)}
                    className={`h-28 w-28 rounded-xl border border-line-strong bg-white p-1.5 shrink-0 cursor-pointer transition hover:scale-[1.03] ${
                      !qr.isActive ? 'opacity-40 grayscale' : ''
                    }`}
                    title="Click to enlarge"
                  >
                    {dataUrl ? (
                      <img src={dataUrl} alt={`${qr.label} QR code`} className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full animate-pulse bg-surface-soft rounded" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1 space-y-2">
                    <StatusBadge tone={qr.isActive ? 'green' : 'red'}>
                      {qr.isActive ? 'Active' : 'Inactive'}
                    </StatusBadge>
                    <div className="font-mono text-[0.66rem] text-ink-muted break-all bg-surface-soft border border-line rounded-lg px-2 py-1.5 leading-snug">
                      {qr.url}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(qr.url)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      Copy URL
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 border-t border-line">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!dataUrl}
                    onClick={() =>
                      downloadQrPng(
                        dataUrl,
                        `qr-${qr.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!dataUrl}
                    onClick={() =>
                      downloadQrPdf({
                        dataUrl,
                        label: qr.label,
                        subLabel: qr.subLabel,
                        url: qr.url,
                        hotelName,
                      })
                    }
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!dataUrl}
                    onClick={() =>
                      printQrCard({
                        dataUrl,
                        label: qr.label,
                        subLabel: qr.subLabel,
                        url: qr.url,
                        hotelName,
                      })
                    }
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleRegenerate(qr)}
                    title="Regenerate QR token"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    New
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Enlarged Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.label || ''}
        subtitle={previewItem?.subLabel || ''}
        maxWidth="max-w-sm"
      >
        {previewItem && qrImages[previewItem._id] && (
          <div className="flex flex-col items-center gap-4">
            <div className="bg-white p-3 rounded-2xl border border-line-strong">
              <img
                src={qrImages[previewItem._id]}
                alt={previewItem.label}
                className="w-60 h-60 object-contain"
              />
            </div>
            <p className="text-xs text-ink-muted text-center break-all">{previewItem.url}</p>
            <div className="flex gap-2 w-full">
              <Button
                className="flex-1"
                onClick={() =>
                  downloadQrPng(
                    qrImages[previewItem._id],
                    `qr-${previewItem.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                  )
                }
              >
                <Download className="h-4 w-4" />
                PNG
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() =>
                  downloadQrPdf({
                    dataUrl: qrImages[previewItem._id],
                    label: previewItem.label,
                    subLabel: previewItem.subLabel,
                    url: previewItem.url,
                    hotelName,
                  })
                }
              >
                <FileDown className="h-4 w-4" />
                PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast} onClose={() => setToast('')} />
    </AdminLayout>
  )
}
