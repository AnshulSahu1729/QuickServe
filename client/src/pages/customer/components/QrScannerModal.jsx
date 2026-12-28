import { useCallback, useEffect, useId, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { Camera, Loader2, Upload } from 'lucide-react'
import LuxuryDialog from './LuxuryDialog.jsx'

export default function QrScannerModal({ open, onClose, onDetected }) {
  const titleId = useId()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const fileInputRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const lockedRef = useRef(false)

  const [cameraError, setCameraError] = useState('')
  const [starting, setStarting] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const handleScanSuccess = useCallback(
    async (rawText) => {
      if (lockedRef.current || !rawText) return
      lockedRef.current = true
      setVerifying(true)
      setCameraError('')
      setStatusMessage('Verifying table QR code…')
      stopCamera()
      try {
        await onDetected(rawText)
      } catch (err) {
        setCameraError(err.message || 'Invalid QR code. Please try again.')
        setStatusMessage('')
        lockedRef.current = false
        setVerifying(false)
      }
    },
    [onDetected, stopCamera],
  )

  useEffect(() => {
    if (!open) {
      stopCamera()
      lockedRef.current = false
      setCameraError('')
      setVerifying(false)
      setStatusMessage('')
      return
    }

    let cancelled = false

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not available in this browser. Upload a QR photo instead.')
        return
      }

      setStarting(true)
      setCameraError('')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        setStarting(false)

        const scanFrame = () => {
          if (cancelled || lockedRef.current) return
          const v = videoRef.current
          const canvas = canvasRef.current
          if (v && canvas && v.readyState >= 2 && v.videoWidth > 0) {
            canvas.width = v.videoWidth
            canvas.height = v.videoHeight
            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
              const code = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              })
              if (code?.data) {
                handleScanSuccess(code.data)
                return
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame)
        }
        rafRef.current = requestAnimationFrame(scanFrame)
      } catch (err) {
        if (cancelled) return
        setStarting(false)
        if (err?.name === 'NotAllowedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access or upload a QR image below.',
          )
        } else {
          setCameraError(
            'Could not open a camera on this device. You can upload a QR image or enter the table code.',
          )
        }
      }
    }

    startCamera()

    return () => {
      cancelled = true
      stopCamera()
    }
  }, [open, stopCamera, handleScanSuccess])

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setCameraError('')
    setVerifying(true)
    setStatusMessage('Reading QR image…')

    try {
      const bitmap = await createImageBitmap(file)
      const canvas = canvasRef.current || document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(bitmap, 0, 0)
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const code = jsQR(imgData.data, imgData.width, imgData.height, {
        inversionAttempts: 'attemptBoth',
      })
      if (!code?.data) {
        setCameraError('No QR code found in that image. Please try a clearer photo.')
        setStatusMessage('')
        setVerifying(false)
        return
      }
      await handleScanSuccess(code.data)
    } catch {
      setCameraError('Could not read that image. Please try another QR screenshot or photo.')
      setStatusMessage('')
      setVerifying(false)
    }
  }

  return (
    <LuxuryDialog
      open={open}
      onClose={() => {
        stopCamera()
        onClose?.()
      }}
      titleId={titleId}
      title="Scan Table QR"
      subtitle="Point Camera at Code"
    >
      <div className="space-y-4">
        {/* Camera Preview Viewfinder */}
        <div className="relative aspect-square w-full max-w-[260px] sm:max-w-[300px] mx-auto overflow-hidden rounded-2xl border border-line-strong bg-[#0E0C09] flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {/* Gold Viewfinder Corner Brackets */}
          {!cameraError && (
            <div className="pointer-events-none absolute inset-7" aria-hidden="true">
              <span className="absolute top-0 left-0 h-7 w-7 border-t-[3px] border-l-[3px] border-[#E8CF97] rounded-tl-lg" />
              <span className="absolute top-0 right-0 h-7 w-7 border-t-[3px] border-r-[3px] border-[#E8CF97] rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 h-7 w-7 border-b-[3px] border-l-[3px] border-[#E8CF97] rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 h-7 w-7 border-b-[3px] border-r-[3px] border-[#E8CF97] rounded-br-lg" />
            </div>
          )}

          {(starting || verifying) && (
            <div className="absolute inset-0 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-[#F7F2E7] px-4 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#E8CF97]" aria-hidden="true" />
              <p className="text-xs font-medium">
                {statusMessage || 'Starting camera…'}
              </p>
            </div>
          )}

          {cameraError && !verifying && (
            <div className="absolute inset-0 bg-surface-soft flex flex-col items-center justify-center gap-2 p-5 text-center">
              <Camera className="h-8 w-8 text-gold/80" aria-hidden="true" />
              <p className="text-xs text-ink-secondary leading-relaxed">{cameraError}</p>
            </div>
          )}
        </div>

        {/* Upload QR Image Fallback */}
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={verifying}
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[44px] rounded-full border border-line-strong bg-surface-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:border-gold transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Upload QR Image Instead
          </button>
          <p className="text-center text-[0.7rem] text-ink-muted">
            Works on mobile rear cameras and desktop QR screenshots.
          </p>
        </div>
      </div>
    </LuxuryDialog>
  )
}
