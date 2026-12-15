'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { useSession } from 'next-auth/react'

export default function AvatarUpload() {
  const { data: session, update } = useSession()
  const [avatarUrl,  setAvatarUrl]  = useState<string | null>(session?.user?.avatarUrl ?? null)
  const [cooldown,   setCooldown]   = useState(0)   // seconds remaining
  const [uploading,  setUploading]  = useState(false)
  const [error,      setError]      = useState('')
  const [success,    setSuccess]    = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch cooldown on mount
  useEffect(() => {
    fetch('/api/account/avatar')
      .then((r) => r.json())
      .then((d) => {
        if (d.remaining > 0) setCooldown(d.remaining)
        if (d.avatarUrl) setAvatarUrl(d.avatarUrl)
      })
      .catch(() => {})
  }, [])

  // Live countdown ticker
  useEffect(() => {
    if (cooldown <= 0) return
    timerRef.current = setInterval(() => {
      setCooldown((s) => {
        if (s <= 1) { clearInterval(timerRef.current!); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current!)
  }, [cooldown])

  function formatCountdown(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, '0')
    const sec = (s % 60).toString().padStart(2, '0')
    return `${m}:${sec}`
  }

  async function handleFile(file: File) {
    setError(''); setSuccess(''); setUploading(true)

    const form = new FormData()
    form.append('avatar', file)

    const res  = await fetch('/api/account/avatar', { method: 'POST', body: form })
    const data = await res.json()
    setUploading(false)

    if (res.status === 429) {
      setCooldown(data.remaining ?? 600)
      setError(`Cooldown active — wait ${formatCountdown(data.remaining ?? 600)}`)
      return
    }
    if (!res.ok) { setError(data.error ?? 'Upload failed'); return }

    setAvatarUrl(data.avatarUrl)
    setCooldown(600)
    setSuccess('Avatar updated!')
    // Update session so header reflects new avatar immediately
    await update({ avatarUrl: data.avatarUrl })
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Current avatar */}
      <div
        className="relative w-24 h-24 rounded-full overflow-hidden bg-brand-100 border-4 border-white shadow-lg cursor-pointer group"
        onClick={() => cooldown <= 0 && !uploading && fileRef.current?.click()}
        title={cooldown > 0 ? `Cooldown: ${formatCountdown(cooldown)}` : 'Click to change avatar'}
      >
        {avatarUrl ? (
          <Image src={avatarUrl} alt="Your avatar" fill className="object-cover" sizes="96px" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-brand-600 text-3xl font-bold">
              {session?.user?.name?.[0]?.toUpperCase() ?? session?.user?.email?.[0]?.toUpperCase() ?? '?'}
            </span>
          </div>
        )}
        {/* Hover overlay */}
        {cooldown <= 0 && !uploading && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        )}
        {/* Spinning upload indicator */}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <svg className="w-6 h-6 text-white animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>
        )}
      </div>

      {/* Cooldown countdown */}
      {cooldown > 0 && (
        <div className="flex items-center gap-1.5 text-sm text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="font-mono font-semibold">{formatCountdown(cooldown)}</span>
          <span>until next change</span>
        </div>
      )}

      {/* Upload button */}
      <button
        onClick={() => fileRef.current?.click()}
        disabled={cooldown > 0 || uploading}
        className="btn-secondary text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        {uploading ? 'Uploading…' : cooldown > 0 ? `Wait ${formatCountdown(cooldown)}` : 'Change Avatar'}
      </button>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />

      {error   && <p className="text-xs text-red-600">{error}</p>}
      {success && <p className="text-xs text-green-600">{success}</p>}
      <p className="text-xs text-gray-400">JPG, PNG, WebP — max 5 MB · 10 min cooldown</p>
    </div>
  )
}
