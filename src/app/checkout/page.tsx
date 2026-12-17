'use client'

import { useState, useEffect } from 'react'
import { useSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link  from 'next/link'
import { useCart } from '@/components/providers/CartProvider'

type Step      = 'info' | 'shipping' | 'payment'
type UserMode  = 'login' | 'register' | 'guest'
type Delivery  = 'courier' | 'postal' | 'pickup'
type Payment   = 'monobank' | 'privat' | 'cash'

// ─── Validation helpers ───────────────────────────────────────────────────────
function isEmail(v: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) }
function isPhone(v: string) { return !v || /^[+\d\s\-()]{7,20}$/.test(v) }

export default function CheckoutPage() {
  const { data: session, status, update } = useSession()
  const router = useRouter()
  const { items, totalPrice, totalCount, clearCart } = useCart()

  const [step,     setStep]     = useState<Step>('info')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({})
  const [orderId,  setOrderId]  = useState<string | null>(null)
  const [userMode, setUserMode] = useState<UserMode>('login')

  // ── Customer info ──────────────────────────────────────────────────────────
  const [customer, setCustomer] = useState({
    firstName: '',
    lastName:  '',
    email:     '',
    phone:     '',
    password:  '',
  })

  // ── Shipping ───────────────────────────────────────────────────────────────
  const [delivery, setDelivery] = useState<Delivery>('courier')
  const [shipping, setShipping] = useState({
    country:  'Ukraine',
    city:     '',
    address:  '',
    zip:      '',
    branch:   '', // for postal/pickup
    note:     '',
  })

  // ── Payment ────────────────────────────────────────────────────────────────
  const [payment,  setPayment]  = useState<Payment>('monobank')
  const [copied,   setCopied]   = useState<string | null>(null)

  function copyCard(num: string) {
    navigator.clipboard.writeText(num.replace(/\s/g, '')).then(() => {
      setCopied(num)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  // Pre-fill from session
  useEffect(() => {
    if (session?.user) {
      const parts = (session.user.name ?? '').split(' ')
      setCustomer((c) => ({
        ...c,
        firstName: parts[0] ?? '',
        lastName:  parts.slice(1).join(' ') ?? '',
        email:     session.user.email ?? '',
      }))
      setUserMode('login') // already authenticated
    }
  }, [session])

  // Redirect if not authenticated and not guest (after trying to place)
  const isAuth = status === 'authenticated'

  if (status === 'loading') return <FullSpinner />

  // Empty cart guard
  if (items.length === 0 && !orderId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-5">🛒</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-6">Add some products before checking out.</p>
        <Link href="/" className="btn-primary">Browse catalog</Link>
      </div>
    )
  }

  // ── Validation ───────────────────────────────────────────────────────────
  function validateInfo(): boolean {
    const e: Record<string, string> = {}
    if (!customer.firstName.trim())       e.firstName = 'Required'
    if (!customer.lastName.trim())        e.lastName  = 'Required'
    if (!isEmail(customer.email))         e.email     = 'Valid email required'
    if (!isPhone(customer.phone))         e.phone     = 'Invalid phone number'
    if (userMode === 'register' && customer.password.length < 6)
      e.password = 'Min 6 characters'
    setFieldErr(e)
    return Object.keys(e).length === 0
  }

  function validateShipping(): boolean {
    const e: Record<string, string> = {}
    if (!shipping.city.trim())    e.city = 'Required'
    if (delivery === 'courier' && !shipping.address.trim()) e.address = 'Required'
    if ((delivery === 'postal' || delivery === 'pickup') && !shipping.branch.trim())
      e.branch = 'Required'
    setFieldErr(e)
    return Object.keys(e).length === 0
  }

  function validateCard(): boolean {
    return true
  }

  // ── Handle registration / login before shipping step ─────────────────────
  async function handleInfoNext() {
    if (!validateInfo()) return
    setError('')

    if (userMode === 'register' && !isAuth) {
      setLoading(true)
      const res  = await fetch('/api/auth/register', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          name:     `${customer.firstName} ${customer.lastName}`,
          email:    customer.email,
          password: customer.password,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Registration failed'); setLoading(false); return }
      await signIn('credentials', { email: customer.email, password: customer.password, redirect: false })
      setLoading(false)
    }

    if (userMode === 'login' && !isAuth) {
      setLoading(true)
      const result = await signIn('credentials', {
        email:    customer.email,
        password: customer.password,
        redirect: false,
      })
      setLoading(false)
      if (result?.error) { setError('Invalid email or password.'); return }
    }

    setStep('shipping')
  }

  // ── Place order ───────────────────────────────────────────────────────────
  async function placeOrder() {
    if (!validateCard()) return
    setLoading(true)
    setError('')
    try {
      const res  = await fetch('/api/orders', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          shipping: {
            firstName: customer.firstName,
            lastName:  customer.lastName,
            email:     customer.email,
            phone:     customer.phone,
            address:   delivery === 'courier' ? shipping.address : `Branch: ${shipping.branch}`,
            city:      shipping.city,
            zip:       shipping.zip,
            country:   shipping.country,
            delivery,
            note:      shipping.note,
          },
          payment,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Order failed'); setLoading(false); return }
      clearCart()
      setOrderId(data.order.id)
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
  }

  // ── Order confirmation ────────────────────────────────────────────────────
  if (orderId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Order Placed! 🎉</h1>
          <p className="text-gray-500 mb-5">
            Thank you, <strong>{customer.firstName}</strong>! Your order is confirmed.
          </p>

          <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2 text-sm mb-6">
            <div className="flex justify-between">
              <span className="text-gray-500">Order ID</span>
              <span className="font-mono text-xs text-gray-700 select-all">{orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Email</span>
              <span className="font-medium">{customer.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Delivery</span>
              <span className="font-medium capitalize">{delivery}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment</span>
              <span className="font-medium">
                {payment === 'monobank' ? '🖤 Monobank' : payment === 'privat' ? '💚 Privat24' : '💵 Cash on delivery'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total</span>
              <span className="font-bold text-brand-600">${totalPrice > 0 ? totalPrice.toFixed(2) : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className="badge bg-yellow-100 text-yellow-700">Pending</span>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            {isAuth && <Link href="/orders" className="btn-primary">My Orders</Link>}
            <Link href="/" className="btn-secondary">Continue Shopping</Link>
          </div>
        </div>
      </div>
    )
  }

  // ── Step progress bar ─────────────────────────────────────────────────────
  const steps = [
    { key: 'info',     label: 'Your Info'  },
    { key: 'shipping', label: 'Shipping'   },
    { key: 'payment',  label: 'Payment'    },
  ]
  const stepIdx = steps.findIndex((s) => s.key === step)

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

      {/* Progress */}
      <div className="flex items-center gap-0 mb-8">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center flex-1 last:flex-none">
            <div className={`flex items-center gap-2 ${i <= stepIdx ? 'text-brand-600' : 'text-gray-400'}`}>
              <span className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                i < stepIdx  ? 'bg-brand-500 text-white' :
                i === stepIdx ? 'bg-brand-500 text-white ring-4 ring-brand-100' :
                'bg-gray-100 text-gray-500'
              }`}>
                {i < stepIdx ? '✓' : i + 1}
              </span>
              <span className="text-sm font-medium hidden sm:block">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-px mx-3 ${i < stepIdx ? 'bg-brand-400' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Main column ──────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* ── STEP 1: Customer info ──────────────────────────────────────── */}
          {step === 'info' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-900 mb-5 flex items-center gap-2 text-lg">
                <span className="w-7 h-7 bg-brand-500 rounded-full text-white text-xs font-bold flex items-center justify-center">1</span>
                Customer Information
              </h2>

              {/* Mode tabs — only if not logged in */}
              {!isAuth && (
                <div className="flex bg-gray-100 rounded-xl p-1 mb-5">
                  {(['login', 'register', 'guest'] as UserMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => { setUserMode(m); setFieldErr({}) }}
                      className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                        userMode === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {m === 'login' ? 'Sign In' : m === 'register' ? 'Register' : 'Guest'}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="First Name *" error={fieldErr.firstName}>
                  <input value={customer.firstName} onChange={(e) => setCustomer({...customer, firstName: e.target.value})}
                    placeholder="John" className="input-field" />
                </Field>
                <Field label="Last Name *" error={fieldErr.lastName}>
                  <input value={customer.lastName} onChange={(e) => setCustomer({...customer, lastName: e.target.value})}
                    placeholder="Doe" className="input-field" />
                </Field>
                <Field label="Email *" error={fieldErr.email}>
                  <input type="email" value={customer.email} onChange={(e) => setCustomer({...customer, email: e.target.value})}
                    placeholder="you@example.com" className="input-field" readOnly={isAuth} />
                </Field>
                <Field label="Phone" error={fieldErr.phone}>
                  <input value={customer.phone} onChange={(e) => setCustomer({...customer, phone: e.target.value})}
                    placeholder="+380 68 123 4567" className="input-field" />
                </Field>

                {/* Password for login/register */}
                {!isAuth && userMode !== 'guest' && (
                  <Field label={userMode === 'login' ? 'Password *' : 'Create Password *'} error={fieldErr.password} className="sm:col-span-2">
                    <input type="password" value={customer.password}
                      onChange={(e) => setCustomer({...customer, password: e.target.value})}
                      placeholder={userMode === 'register' ? 'Min 6 characters' : '••••••••'}
                      className="input-field" />
                  </Field>
                )}
              </div>

              {error && <ErrorBanner msg={error} />}

              <button
                onClick={handleInfoNext}
                disabled={loading}
                className="btn-primary w-full mt-6 py-3 flex items-center justify-center gap-2 font-semibold"
              >
                {loading ? <><BtnSpinner />Processing…</> : (
                  <>Continue to Shipping <Arrow /></>
                )}
              </button>
            </div>
          )}

          {/* ── STEP 2: Shipping ──────────────────────────────────────────── */}
          {step === 'shipping' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-900 mb-5 flex items-center gap-2 text-lg">
                <span className="w-7 h-7 bg-brand-500 rounded-full text-white text-xs font-bold flex items-center justify-center">2</span>
                Shipping Details
              </h2>

              {/* Delivery method */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Method *</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { value: 'courier', icon: '🚚', label: 'Courier',       desc: 'Door to door' },
                    { value: 'postal',  icon: '📦', label: 'Postal Service', desc: 'Branch pickup'  },
                    { value: 'pickup',  icon: '🏪', label: 'Pickup Point',   desc: 'Self pickup'    },
                  ].map((opt) => (
                    <label key={opt.value}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 cursor-pointer transition-all text-center ${
                        delivery === opt.value
                          ? 'border-brand-400 bg-brand-50'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <input type="radio" name="delivery" value={opt.value}
                        checked={delivery === opt.value}
                        onChange={() => setDelivery(opt.value as Delivery)}
                        className="hidden" />
                      <span className="text-2xl">{opt.icon}</span>
                      <span className="text-sm font-medium text-gray-900">{opt.label}</span>
                      <span className="text-xs text-gray-500">{opt.desc}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Country">
                  <select value={shipping.country} onChange={(e) => setShipping({...shipping, country: e.target.value})}
                    className="input-field">
                    {['Ukraine','Poland','Germany','USA','UK','France','Other'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="City *" error={fieldErr.city}>
                  <input value={shipping.city} onChange={(e) => setShipping({...shipping, city: e.target.value})}
                    placeholder="Kyiv" className="input-field" />
                </Field>

                {delivery === 'courier' && (
                  <Field label="Street Address *" error={fieldErr.address} className="sm:col-span-2">
                    <input value={shipping.address} onChange={(e) => setShipping({...shipping, address: e.target.value})}
                      placeholder="Street, building, apartment" className="input-field" />
                  </Field>
                )}

                {(delivery === 'postal' || delivery === 'pickup') && (
                  <Field label={delivery === 'postal' ? 'Branch Number *' : 'Pickup Point Address *'} error={fieldErr.branch} className="sm:col-span-2">
                    <input value={shipping.branch} onChange={(e) => setShipping({...shipping, branch: e.target.value})}
                      placeholder={delivery === 'postal' ? 'e.g. Nova Poshta #42' : 'e.g. Mall of Ukraine, 1st floor'}
                      className="input-field" />
                  </Field>
                )}

                <Field label="ZIP Code" className="sm:col-span-1">
                  <input value={shipping.zip} onChange={(e) => setShipping({...shipping, zip: e.target.value})}
                    placeholder="01001" className="input-field" />
                </Field>

                <Field label="Order Note" className="sm:col-span-2">
                  <textarea value={shipping.note} onChange={(e) => setShipping({...shipping, note: e.target.value})}
                    rows={2} placeholder="Leave a note for delivery…" className="input-field resize-none" />
                </Field>
              </div>

              {error && <ErrorBanner msg={error} />}

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep('info')} className="btn-secondary flex-1 py-3">← Back</button>
                <button
                  onClick={() => { if (validateShipping()) { setError(''); setStep('payment') } }}
                  className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 font-semibold"
                >
                  Continue to Payment <Arrow />
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: Payment ───────────────────────────────────────────── */}
          {step === 'payment' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-900 mb-5 flex items-center gap-2 text-lg">
                <span className="w-7 h-7 bg-brand-500 rounded-full text-white text-xs font-bold flex items-center justify-center">3</span>
                Payment Method
              </h2>

              <div className="space-y-3 mb-5">
                {[
                  { value: 'monobank', icon: '🖤', label: 'Monobank',         desc: 'Transfer to card' },
                  { value: 'privat',   icon: '💚', label: 'Privat24',          desc: 'Transfer to card' },
                  { value: 'cash',     icon: '💵', label: 'Cash on Delivery',  desc: 'Pay when you receive' },
                ].map((opt) => (
                  <label key={opt.value}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      payment === opt.value
                        ? 'border-brand-400 bg-brand-50'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <input type="radio" name="payment" value={opt.value}
                      checked={payment === opt.value}
                      onChange={() => setPayment(opt.value as Payment)}
                      className="accent-brand-500" />
                    <span className="text-2xl">{opt.icon}</span>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{opt.label}</p>
                      <p className="text-xs text-gray-500">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              {/* Monobank card */}
              {payment === 'monobank' && (
                <div className="rounded-2xl overflow-hidden mb-5">
                  <div className="bg-gradient-to-br from-gray-900 to-gray-800 p-5">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                          <span className="text-black font-black text-xs">m</span>
                        </div>
                        <span className="text-white font-semibold text-sm">monobank</span>
                      </div>
                      <span className="text-gray-400 text-xs">Visa</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCard('4874 0700 1923 7152')}
                      title="Click to copy"
                      className="group w-full text-left"
                    >
                      <p className="text-gray-400 text-xs mb-1">Card number — click to copy</p>
                      <div className="flex items-center gap-3">
                        <span className="text-white font-mono text-xl tracking-widest">
                          4874 0700 1923 7152
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full transition-colors ${
                          copied === '4874 0700 1923 7152'
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-700 text-gray-300 group-hover:bg-gray-600'
                        }`}>
                          {copied === '4874 0700 1923 7152' ? '✓ Copied!' : 'Copy'}
                        </span>
                      </div>
                    </button>
                  </div>
                  <div className="bg-gray-800 px-5 py-3 text-xs text-gray-400">
                    After payment, please send a screenshot to confirm your order.
                  </div>
                </div>
              )}

              {/* Privat24 card */}
              {payment === 'privat' && (
                <div className="rounded-2xl overflow-hidden mb-5">
                  <div className="bg-gradient-to-br from-green-800 to-green-900 p-5">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-400 rounded-full flex items-center justify-center">
                          <span className="text-green-900 font-black text-xs">P</span>
                        </div>
                        <span className="text-white font-semibold text-sm">Privat24</span>
                      </div>
                      <span className="text-green-400 text-xs">Mastercard</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCard('5168752118269565')}
                      title="Click to copy"
                      className="group w-full text-left"
                    >
                      <p className="text-green-300 text-xs mb-1">Card number — click to copy</p>
                      <div className="flex items-center gap-3">
                        <span className="text-white font-mono text-xl tracking-widest">
                          5168 7521 1826 9565
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full transition-colors ${
                          copied === '5168752118269565'
                            ? 'bg-green-400 text-green-900'
                            : 'bg-green-700 text-green-300 group-hover:bg-green-600'
                        }`}>
                          {copied === '5168752118269565' ? '✓ Copied!' : 'Copy'}
                        </span>
                      </div>
                    </button>
                  </div>
                  <div className="bg-green-900 px-5 py-3 text-xs text-green-400">
                    After payment, please send a screenshot to confirm your order.
                  </div>
                </div>
              )}

              {error && <ErrorBanner msg={error} />}

              <div className="flex gap-3">
                <button onClick={() => setStep('shipping')} className="btn-secondary flex-1 py-3">← Back</button>
                <button
                  onClick={placeOrder}
                  disabled={loading}
                  className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 font-semibold text-base"
                >
                  {loading
                    ? <><BtnSpinner />Placing order…</>
                    : <>Place Order · ${totalPrice.toFixed(2)}</>
                  }
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Order Summary sidebar ─────────────────────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sticky top-24">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center justify-between">
              Order Summary
              <span className="text-xs font-normal text-gray-400">{totalCount} items</span>
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto scrollbar-hide pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 items-center">
                  <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                    <Image src={item.product.image} alt={item.product.title} fill className="object-cover" sizes="44px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{item.product.title}</p>
                    <p className="text-xs text-gray-500">× {item.quantity} · ${item.product.price.toFixed(2)}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-900 shrink-0">
                    ${(item.product.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 mt-4 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>${totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Shipping</span>
                <span className="text-green-600 font-medium">Free</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                <span>Total</span>
                <span className="text-brand-600">${totalPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Delivery summary if chosen */}
            {step !== 'info' && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-600 space-y-1">
                {customer.firstName && (
                  <p className="font-medium">{customer.firstName} {customer.lastName}</p>
                )}
                {shipping.city && (
                  <p>{shipping.city}{shipping.address ? `, ${shipping.address}` : ''}</p>
                )}
                {delivery && (
                  <p className="text-gray-400 capitalize">📦 {delivery}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Small helpers ────────────────────────────────────────────────────────────
function Field({ label, error, children, className = '', labelClass = '' }: {
  label: string; error?: string; children: React.ReactNode
  className?: string; labelClass?: string
}) {
  return (
    <div className={className}>
      <label className={`block text-sm font-medium mb-1 ${labelClass || 'text-gray-700'}`}>{label}</label>
      {children}
      {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
  )
}

function ErrorBanner({ msg }: { msg: string }) {
  return (
    <div className="mt-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      {msg}
    </div>
  )
}

function Arrow() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  )
}

function BtnSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  )
}

function FullSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <svg className="w-9 h-9 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
      </svg>
    </div>
  )
}
