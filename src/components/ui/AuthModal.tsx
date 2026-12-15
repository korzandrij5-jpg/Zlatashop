'use client'

import { useState, useEffect } from 'react'
import { signIn }    from 'next-auth/react'
import { useRouter } from 'next/navigation'
import GoogleButton  from '@/components/ui/GoogleButton'
import OrDivider     from '@/components/ui/OrDivider'

interface Props {
  open:          boolean
  onClose:       () => void
  /** If set, shows the "sign in to add this item" notice */
  pendingProduct?: { title: string; image: string } | null
  defaultTab?:   'login' | 'register'
}

export default function AuthModal({ open, onClose, pendingProduct, defaultTab = 'register' }: Props) {
  const router = useRouter()
  const [tab,      setTab]      = useState<'login' | 'register'>(defaultTab)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  // Login form state
  const [lEmail,    setLEmail]    = useState('')
  const [lPassword, setLPassword] = useState('')

  // Register form state
  const [rName,     setRName]     = useState('')
  const [rEmail,    setREmail]    = useState('')
  const [rPassword, setRPassword] = useState('')
  const [rConfirm,  setRConfirm]  = useState('')

  // Reset errors when switching tabs
  useEffect(() => { setError('') }, [tab])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Lock scroll when open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const result = await signIn('credentials', { email: lEmail, password: lPassword, redirect: false })
    setLoading(false)
    if (result?.error) { setError('Invalid email or password.'); return }
    onClose()
    router.refresh()
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (rPassword !== rConfirm)  { setError('Passwords do not match.'); return }
    if (rPassword.length < 6)    { setError('Password must be at least 6 characters.'); return }
    setLoading(true)

    const res  = await fetch('/api/auth/register', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name: rName, email: rEmail, password: rPassword }),
    })
    const data = await res.json()
    if (!res.ok) { setLoading(false); setError(data.error || 'Registration failed.'); return }

    const result = await signIn('credentials', { email: rEmail, password: rPassword, redirect: false })
    setLoading(false)
    if (result?.error) { setError('Auto-login failed. Please sign in manually.'); return }
    onClose()
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md animate-fadeIn overflow-hidden">

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors z-10"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Pending-item notice */}
        {pendingProduct && (
          <div className="bg-brand-50 border-b border-brand-100 px-5 py-3 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pendingProduct.image}
              alt={pendingProduct.title}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
            <p className="text-sm text-brand-800">
              <span className="font-semibold">Sign in to add</span>{' '}
              <span className="italic truncate">{pendingProduct.title}</span>{' '}
              to your cart.
            </p>
          </div>
        )}

        <div className="p-7">
          {/* Brand */}
          <div className="text-center mb-5">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center mx-auto mb-2">
              <span className="text-white font-bold text-lg">Z</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">
              {tab === 'login' ? 'Welcome back' : 'Create account'}
            </h2>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-gray-100 rounded-lg p-1 mb-5">
            <button
              onClick={() => setTab('register')}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                tab === 'register' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Register
            </button>
            <button
              onClick={() => setTab('login')}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                tab === 'login' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Sign in
            </button>
          </div>

          {/* Google */}
          <GoogleButton
            callbackUrl="/"
            label={tab === 'login' ? 'Continue with Google' : 'Sign up with Google'}
          />

          <OrDivider />

          {/* Error */}
          {error && (
            <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          {/* ── Login form ───────────────────────────────────────── */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={lEmail} onChange={(e) => setLEmail(e.target.value)}
                  required autoComplete="email" placeholder="you@example.com" className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input type="password" value={lPassword} onChange={(e) => setLPassword(e.target.value)}
                  required autoComplete="current-password" placeholder="••••••••" className="input-field" />
              </div>
              <button type="submit" disabled={loading}
                className="btn-primary w-full py-2.5 flex items-center justify-center gap-2 mt-1">
                {loading ? <><Spinner />Signing in…</> : 'Sign in'}
              </button>
            </form>
          )}

          {/* ── Register form ─────────────────────────────────────── */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input type="text" value={rName} onChange={(e) => setRName(e.target.value)}
                  autoComplete="name" placeholder="Your full name" className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)}
                  required autoComplete="email" placeholder="you@example.com" className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input type="password" value={rPassword} onChange={(e) => setRPassword(e.target.value)}
                  required autoComplete="new-password" placeholder="At least 6 characters" className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <input type="password" value={rConfirm} onChange={(e) => setRConfirm(e.target.value)}
                  required autoComplete="new-password" placeholder="Repeat your password" className="input-field" />
              </div>
              <button type="submit" disabled={loading}
                className="btn-primary w-full py-2.5 flex items-center justify-center gap-2 mt-1">
                {loading ? <><Spinner />Creating account…</> : 'Create account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  )
}
