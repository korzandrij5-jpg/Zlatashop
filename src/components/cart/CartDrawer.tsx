'use client'

import Image    from 'next/image'
import Link     from 'next/link'
import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter }  from 'next/navigation'
import { useCart }    from '@/components/providers/CartProvider'

export default function CartDrawer() {
  const { data: session }  = useSession()
  const router = useRouter()
  const {
    items, totalCount, totalPrice,
    drawerOpen, closeDrawer,
    removeItem, updateQty,
    openAuthModal,
  } = useCart()

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') closeDrawer() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [closeDrawer])

  // Lock scroll when open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  function handleCheckout() {
    closeDrawer()
    router.push('/checkout')
  }

  return (
    <>
      {/* Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
          onClick={closeDrawer}
          aria-hidden
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col
          transition-transform duration-300 ease-in-out
          ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
        role="dialog"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <h2 className="font-semibold text-gray-900">Shopping Cart</h2>
            {totalCount > 0 && (
              <span className="bg-brand-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </div>
          <button
            onClick={closeDrawer}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            aria-label="Close cart"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              {!session ? (
                <>
                  <p className="text-gray-700 font-semibold mb-1">Sign in to start shopping</p>
                  <p className="text-gray-400 text-sm mb-5">Create an account or log in to save items.</p>
                  <button onClick={() => { closeDrawer(); openAuthModal() }} className="btn-primary text-sm">
                    Sign up / Log in
                  </button>
                </>
              ) : (
                <>
                  <p className="text-gray-500 font-medium">Your cart is empty</p>
                  <p className="text-gray-400 text-sm mt-1">Add some products to get started</p>
                  <button onClick={closeDrawer} className="mt-4 btn-primary text-sm">Browse catalog</button>
                </>
              )}
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-3 bg-gray-50 rounded-xl p-3">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                  <Image src={item.product.image} alt={item.product.title} fill className="object-cover" sizes="64px" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.product.title}</p>
                  <p className="text-xs text-gray-500 mb-2">${item.product.price.toFixed(2)} each</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.productId, item.quantity - 1)}
                      className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors text-sm font-bold"
                      aria-label="Decrease"
                    >−</button>
                    <span className="text-sm font-semibold text-gray-800 w-5 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.productId, item.quantity + 1)}
                      className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors text-sm font-bold"
                      aria-label="Increase"
                    >+</button>
                    <span className="ml-auto text-sm font-bold text-brand-600">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="shrink-0 p-1 text-gray-300 hover:text-red-500 transition-colors self-start"
                  aria-label="Remove item"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-4 space-y-3 bg-white">
            {/* Subtotal */}
            <div className="flex justify-between text-sm text-gray-600">
              <span>{totalCount} item{totalCount !== 1 ? 's' : ''}</span>
              <div className="text-right">
                <p className="text-xs text-gray-400">Subtotal</p>
                <p className="font-bold text-gray-900 text-lg">${totalPrice.toFixed(2)}</p>
              </div>
            </div>

            {/* Shipping note */}
            <p className="text-xs text-green-600 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Free shipping on all orders
            </p>

            {/* Proceed to checkout */}
            <button
              onClick={handleCheckout}
              className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-base font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Proceed to Checkout
            </button>

            <Link
              href="/account"
              onClick={closeDrawer}
              className="block text-center text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              View full cart in account →
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
