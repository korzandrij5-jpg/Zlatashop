'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter }  from 'next/navigation'
import Image from 'next/image'
import Link  from 'next/link'

interface OrderItem {
  id: string; title: string; image: string; price: number; quantity: number
}
interface Order {
  id: string; status: string; total: number; payment: string
  createdAt: string; shipping: string; items: OrderItem[]
}

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING:    { label: 'Pending',    cls: 'bg-yellow-100 text-yellow-700' },
  PROCESSING: { label: 'Processing', cls: 'bg-blue-100 text-blue-700'    },
  SHIPPED:    { label: 'Shipped',    cls: 'bg-purple-100 text-purple-700' },
  DELIVERED:  { label: 'Delivered',  cls: 'bg-green-100 text-green-700'  },
  CANCELLED:  { label: 'Cancelled',  cls: 'bg-red-100 text-red-600'      },
}

export default function OrdersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [orders,  setOrders]  = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [openId,  setOpenId]  = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login?callbackUrl=/orders')
  }, [status, router])

  useEffect(() => {
    if (status !== 'authenticated') return
    fetch('/api/orders')
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false))
  }, [status])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="w-8 h-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
        <Link href="/" className="btn-secondary text-sm">Continue shopping</Link>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📦</div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">No orders yet</h2>
          <p className="text-gray-500 mb-6">Start shopping to see your orders here.</p>
          <Link href="/" className="btn-primary">Browse catalog</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            let ship: any = {}
            try { ship = JSON.parse(order.shipping) } catch {}
            const isOpen = openId === order.id
            const st = STATUS[order.status] ?? { label: order.status, cls: 'bg-gray-100 text-gray-600' }

            return (
              <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Order header */}
                <button
                  onClick={() => setOpenId(isOpen ? null : order.id)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4 text-left">
                    <div>
                      <p className="text-xs text-gray-400 font-mono">#{order.id.slice(-8).toUpperCase()}</p>
                      <p className="text-sm font-semibold text-gray-900 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <span className={`badge text-xs ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-gray-900">${order.total.toFixed(2)}</span>
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {/* Expandable details */}
                {isOpen && (
                  <div className="border-t border-gray-100 px-5 py-4 space-y-4 animate-fadeIn">

                    {/* Items */}
                    <div className="space-y-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex gap-3 items-center">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            <Image src={item.image} alt={item.title} fill className="object-cover" sizes="48px" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                            <p className="text-xs text-gray-500">× {item.quantity} · ${item.price.toFixed(2)} each</p>
                          </div>
                          <span className="text-sm font-bold text-gray-900 shrink-0">
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Meta */}
                    <div className="grid grid-cols-2 gap-3 text-xs text-gray-600 border-t border-gray-100 pt-4">
                      <div>
                        <p className="text-gray-400 font-medium mb-0.5">Delivery to</p>
                        <p>{ship.firstName} {ship.lastName}</p>
                        {ship.address && <p>{ship.address}</p>}
                        {ship.city    && <p>{ship.city}, {ship.country}</p>}
                      </div>
                      <div>
                        <p className="text-gray-400 font-medium mb-0.5">Payment</p>
                        <p>{order.payment === 'monobank' ? '🖤 Monobank' : order.payment === 'privat' ? '💚 Privat24' : '💵 Cash on delivery'}</p>
                        <p className="text-gray-400 mt-1 font-medium">Delivery</p>
                        <p className="capitalize">{ship.delivery ?? 'courier'}</p>
                      </div>
                    </div>

                    {/* Total */}
                    <div className="flex justify-between items-center border-t border-gray-100 pt-3">
                      <span className="text-sm text-gray-500">Order total</span>
                      <span className="font-bold text-brand-600 text-lg">${order.total.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
