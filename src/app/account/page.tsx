'use client'

import { useSession } from 'next-auth/react'
import { useRouter }  from 'next/navigation'
import { useEffect }  from 'react'
import Image          from 'next/image'
import Link           from 'next/link'
import AvatarUpload   from '@/components/account/AvatarUpload'
import { useCart }    from '@/components/providers/CartProvider'

export default function AccountPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { items, totalCount, totalPrice, updateQty, removeItem, openDrawer } = useCart()

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login?callbackUrl=/account')
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="w-8 h-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>
    )
  }

  if (!session) return null

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Account</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Left column: Profile + Avatar ─────────────────────────── */}
        <div className="lg:col-span-1 space-y-6">

          {/* Profile card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
            <AvatarUpload />
            <div className="mt-4">
              <h2 className="font-semibold text-gray-900 text-lg">
                {session.user.name ?? 'User'}
              </h2>
              <p className="text-gray-500 text-sm">{session.user.email}</p>
              <span className={`badge mt-2 ${
                session.user.role === 'ADMIN'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {session.user.role}
              </span>
            </div>
          </div>

          {/* Quick links */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-1">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">
              Quick links
            </h3>
            {[
              { href: '/',         label: 'Browse Catalog',  icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
              ...(session.user.role === 'ADMIN'
                ? [{ href: '/admin', label: 'Admin Dashboard', icon: 'M4 6h16M4 10h16M4 14h16M4 18h16' }]
                : []),
            ].map((l) => (
              <Link key={l.href} href={l.href}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={l.icon} />
                </svg>
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        {/* ── Right column: Cart ─────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <h2 className="font-semibold text-gray-900">My Cart</h2>
                {totalCount > 0 && (
                  <span className="bg-brand-100 text-brand-700 text-xs font-bold px-2 py-0.5 rounded-full">
                    {totalCount} item{totalCount !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {items.length > 0 && (
                <button
                  onClick={openDrawer}
                  className="text-xs text-brand-600 hover:text-brand-800 font-medium transition-colors flex items-center gap-1"
                >
                  Open drawer →
                </button>
              )}
            </div>

            {/* Cart items */}
            {items.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium">Your cart is empty</p>
                <Link href="/" className="mt-3 btn-primary text-sm inline-block">Browse products</Link>
              </div>
            ) : (
              <div>
                <div className="divide-y divide-gray-50">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                        <Image
                          src={item.product.image}
                          alt={item.product.title}
                          fill className="object-cover" sizes="64px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/product/${item.productId}`}
                          className="text-sm font-medium text-gray-900 hover:text-brand-600 transition-colors line-clamp-1">
                          {item.product.title}
                        </Link>
                        <p className="text-xs text-gray-500 mt-0.5">{item.product.category}</p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => updateQty(item.productId, item.quantity - 1)}
                              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 font-bold text-sm transition-colors"
                            >−</button>
                            <span className="text-sm font-semibold text-gray-800 w-5 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQty(item.productId, item.quantity + 1)}
                              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 font-bold text-sm transition-colors"
                            >+</button>
                          </div>
                          <span className="text-xs text-gray-400">${item.product.price.toFixed(2)} each</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end justify-between shrink-0">
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="text-gray-300 hover:text-red-500 transition-colors"
                          aria-label="Remove"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                        <span className="text-sm font-bold text-brand-600">
                          ${(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50">
                  <div>
                    <p className="text-xs text-gray-500">Total ({totalCount} items)</p>
                    <p className="text-xl font-bold text-gray-900">${totalPrice.toFixed(2)}</p>
                  </div>
                  <button onClick={openDrawer} className="btn-primary flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                    Open Cart Drawer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
