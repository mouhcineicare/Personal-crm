'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { CAR_TYPES, type GuideSet, type GuideShot } from '@/lib/types'

export default function SessionPage() {
  const supabase = createClient()
  const router = useRouter()
  const { setId } = useParams<{ setId: string }>()

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [guideSet, setGuideSet] = useState<GuideSet & { guide_shots: GuideShot[] } | null>(null)
  const [shotIndex, setShotIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [capturing, setCapturing] = useState(false)
  const [capturedCount, setCapturedCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      const { data } = await supabase
        .from('guide_sets')
        .select('*, guide_shots(*)')
        .eq('id', setId)
        .eq('user_id', user.id)
        .single()
      if (!data) { router.push('/guides'); return }
      const sorted = {
        ...data,
        guide_shots: (data.guide_shots ?? []).sort((a: GuideShot, b: GuideShot) => a.shot_order - b.shot_order),
      }
      setGuideSet(sorted)
      setLoading(false)
      startCamera()
    })
    return () => stopCamera()
  }, [setId])

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch {
      setCameraError('Camera access denied. Please allow camera permission and reload.')
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  function capture() {
    if (!videoRef.current || !guideSet) return
    setCapturing(true)
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const shot = guideSet.guide_shots[shotIndex]
    const carLabel = CAR_TYPES.find((c) => c.value === guideSet.car_type)?.label ?? guideSet.car_type
    const filename = `${carLabel}-${shot.label}`.replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase()

    canvas.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${filename}.jpg`
      a.click()
      URL.revokeObjectURL(a.href)

      setCapturedCount((p) => p + 1)
      setCapturing(false)

      const nextIndex = shotIndex + 1
      if (nextIndex >= guideSet.guide_shots.length) {
        stopCamera()
        setDone(true)
      } else {
        setShotIndex(nextIndex)
      }
    }, 'image/jpeg', 0.92)
  }

  function skip() {
    if (!guideSet) return
    const nextIndex = shotIndex + 1
    if (nextIndex >= guideSet.guide_shots.length) {
      stopCamera()
      setDone(true)
    } else {
      setShotIndex(nextIndex)
    }
  }

  function prev() {
    if (shotIndex > 0) setShotIndex(shotIndex - 1)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <p className="text-muted text-sm">Loading…</p>
      </div>
    )
  }

  if (!guideSet || guideSet.guide_shots.length === 0) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center flex-col gap-4">
        <p className="text-muted text-sm">No shots defined for this guide set.</p>
        <Link href="/guides" className="text-xs text-text underline">Back to guides</Link>
      </div>
    )
  }

  if (done) {
    const carLabel = CAR_TYPES.find((c) => c.value === guideSet.car_type)?.label ?? guideSet.car_type
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center flex-col gap-6">
        <div className="text-center">
          <p className="text-motorsport text-5xl mb-4">✓</p>
          <h1 className="text-text text-xl font-semibold mb-2">Session complete</h1>
          <p className="text-muted text-sm">
            {carLabel} · {guideSet.name} · {capturedCount} photo{capturedCount !== 1 ? 's' : ''} captured
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              setShotIndex(0)
              setDone(false)
              setCapturedCount(0)
              startCamera()
            }}
            className="text-xs bg-surface-2 hover:bg-[#222222] text-text px-4 py-2 rounded border border-border transition-colors"
          >
            Restart session
          </button>
          <Link href="/guides" className="text-xs text-muted hover:text-text px-4 py-2">
            Back to guides
          </Link>
        </div>
      </div>
    )
  }

  const currentShot = guideSet.guide_shots[shotIndex]
  const total = guideSet.guide_shots.length
  const carLabel = CAR_TYPES.find((c) => c.value === guideSet.car_type)?.label ?? guideSet.car_type
  const progress = Math.round(((shotIndex) / total) * 100)

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/guides" onClick={stopCamera} className="text-muted hover:text-text text-sm">
            ← Back
          </Link>
          <span className="text-border">|</span>
          <span className="text-text text-sm font-medium">{carLabel} · {guideSet.name}</span>
        </div>
        <span className="text-muted text-sm">
          Shot {shotIndex + 1} / {total}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-surface-2">
        <div
          className="h-full bg-motorsport transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Shot label */}
      <div className="px-6 py-5 text-center">
        <h2 className="text-text text-lg font-semibold tracking-tight">{currentShot.label}</h2>
        <p className="text-muted text-xs mt-1">
          {shotIndex > 0 ? `Previous: ${guideSet.guide_shots[shotIndex - 1].label}` : 'First shot'}
          {shotIndex < total - 1 ? ` · Next: ${guideSet.guide_shots[shotIndex + 1].label}` : ''}
        </p>
      </div>

      {/* Camera view */}
      <div className="flex-1 flex items-center justify-center px-6 pb-4">
        <div className="relative w-full max-w-2xl">
          {cameraError ? (
            <div className="bg-surface border border-border rounded-lg p-8 text-center">
              <p className="text-muted text-sm">{cameraError}</p>
            </div>
          ) : (
            <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
              {/* Live camera feed */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Frame overlay — border guide */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <div
                  className="border-2 rounded"
                  style={{
                    width: '85%',
                    height: '78%',
                    borderColor: 'rgba(245, 200, 66, 0.7)',
                    boxShadow: '0 0 0 9999px rgba(0,0,0,0.35)',
                  }}
                />
              </div>

              {/* Corner marks */}
              {[
                'top-[11%] left-[7.5%]',
                'top-[11%] right-[7.5%]',
                'bottom-[11%] left-[7.5%]',
                'bottom-[11%] right-[7.5%]',
              ].map((pos, i) => (
                <div
                  key={i}
                  className={`absolute w-4 h-4 pointer-events-none ${pos}`}
                  style={{
                    borderColor: '#f5c842',
                    borderTopWidth: i < 2 ? 2 : 0,
                    borderBottomWidth: i >= 2 ? 2 : 0,
                    borderLeftWidth: i % 2 === 0 ? 2 : 0,
                    borderRightWidth: i % 2 === 1 ? 2 : 0,
                  }}
                />
              ))}

              {/* Shot label overlay */}
              <div className="absolute top-3 left-0 right-0 flex justify-center pointer-events-none">
                <span className="bg-black/60 text-text text-xs px-3 py-1 rounded-full">
                  {currentShot.label}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 py-5 border-t border-border flex items-center justify-between max-w-2xl mx-auto w-full">
        <button
          onClick={prev}
          disabled={shotIndex === 0}
          className="text-sm text-muted hover:text-text disabled:opacity-30 transition-colors px-3 py-1.5"
        >
          ← Prev
        </button>

        <button
          onClick={capture}
          disabled={capturing || !!cameraError}
          className="w-16 h-16 rounded-full bg-text hover:bg-[#cccccc] disabled:opacity-50 transition-colors flex items-center justify-center"
          title="Capture"
        >
          <span className="w-12 h-12 rounded-full bg-bg border-2 border-surface-2 block" />
        </button>

        <button
          onClick={skip}
          className="text-sm text-muted hover:text-text transition-colors px-3 py-1.5"
        >
          Skip →
        </button>
      </div>
    </div>
  )
}
