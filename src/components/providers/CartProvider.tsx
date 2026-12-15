'use client'

import {
  createContext, useContext, useState, useEffect, useCallback, useRef,
  type ReactNode,
} from 'react'
import { useSession } from 'next-auth/react'
import type { CartItem, Product } from '@/types'
import AuthModal from '@/components/ui/AuthModal'

// ─── Flying animation state ───────────────────────────────────────────────────
export interface FlyParams {
  fromRect: DOMRect
  imageUrl: string
}

interface CartCtx {
  items:        CartItem[]
  totalCount:   number
  totalPrice:   number
  drawerOpen:   boolean
  flyParams:    FlyParams | null
  openDrawer:   () => void
  closeDrawer:  () => void
  toggleDrawer: () => void
  /** Requires auth — opens modal automatically for guests */
  addItem:      (product: Product, fromRect?: DOMRect) => Promise<void>
  removeItem:   (productId: string) => Promise<void>
  updateQty:    (productId: string, qty: number) => Promise<void>
  clearCart:    () => void
  cartIconRef:  React.RefObject<HTMLButtonElement>
  /** Open auth modal manually (e.g. from header cart icon for guests) */
  openAuthModal: () => void
}

const CartContext = createContext<CartCtx | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

// ─── Local-storage helpers (authenticated users only) ────────────────────────
const LS_KEY = 'zlata_cart'
function lsSave(items: CartItem[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(LS_KEY, JSON.stringify(items))
}
function lsClear() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(LS_KEY)
}

// ─── Map raw DB row → CartItem ────────────────────────────────────────────────
function mapRaw(raw: any): CartItem {
  let specs  = {}
  let styles = {
    bgColor: '#fff', textColor: '#111', accentColor: '#e91e63',
    borderRadius: '12px', shadow: 'md' as const, fontWeight: 'normal' as const,
  }
  try { specs  = JSON.parse(raw.product.specs  ?? '{}') } catch {}
  try { styles = JSON.parse(raw.product.styles ?? '{}') } catch {}
  return {
    id:        raw.id,
    productId: raw.productId,
    quantity:  raw.quantity,
    product:   { ...raw.product, specs, styles },
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()

  const [items,       setItems]       = useState<CartItem[]>([])
  const [drawerOpen,  setDrawerOpen]  = useState(false)
  const [flyParams,   setFlyParams]   = useState<FlyParams | null>(null)
  const [authOpen,    setAuthOpen]    = useState(false)
  const [pendingProd, setPendingProd] = useState<Product | null>(null)
  const [pendingRect, setPendingRect] = useState<DOMRect | undefined>(undefined)

  const cartIconRef = useRef<HTMLButtonElement>(null!)

  // ── Load cart from DB (authenticated only) ───────────────────────────────
  const loadCart = useCallback(async () => {
    if (status === 'authenticated') {
      try {
        const res  = await fetch('/api/cart')
        const data = await res.json()
        const dbItems: CartItem[] = (data.items ?? []).map(mapRaw)
        setItems(dbItems)
        lsSave(dbItems)
      } catch {}
    } else if (status === 'unauthenticated') {
      // Guests have no cart — clear everything
      setItems([])
      lsClear()
    }
  }, [status])

  useEffect(() => { loadCart() }, [loadCart])

  // ── After sign-in: auto-add pending product ──────────────────────────────
  const prevStatus = useRef(status)
  useEffect(() => {
    if (
      prevStatus.current !== 'authenticated' &&
      status === 'authenticated' &&
      pendingProd
    ) {
      // User just signed in — add the product they tried to add
      const prod = pendingProd
      const rect = pendingRect
      setPendingProd(null)
      setPendingRect(undefined)
      // Small delay so loadCart finishes first
      setTimeout(() => addItemAuthenticated(prod, rect), 400)
    }
    prevStatus.current = status
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  // ── Derived values ────────────────────────────────────────────────────────
  const totalCount = items.reduce((s, i) => s + i.quantity, 0)
  const totalPrice = items.reduce((s, i) => s + i.quantity * i.product.price, 0)

  // ── Fly animation helper ──────────────────────────────────────────────────
  function triggerFly(product: Product, fromRect?: DOMRect) {
    if (!fromRect) return
    setFlyParams({ fromRect, imageUrl: product.image })
    setTimeout(() => setFlyParams(null), 800)
  }

  // ── Add item (authenticated path, called internally) ─────────────────────
  const addItemAuthenticated = useCallback(async (product: Product, fromRect?: DOMRect) => {
    triggerFly(product, fromRect)

    // Optimistic UI
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      const next = existing
        ? prev.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i)
        : [...prev, { id: `local-${product.id}`, productId: product.id, quantity: 1, product }]
      lsSave(next)
      return next
    })

    // Persist to DB
    try {
      await fetch('/api/cart', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ productId: product.id, quantity: 1 }),
      })
      loadCart()
    } catch {}
  }, [loadCart])

  // ── Public addItem — guards against unauthenticated use ──────────────────
  const addItem = useCallback(async (product: Product, fromRect?: DOMRect) => {
    if (status === 'authenticated') {
      await addItemAuthenticated(product, fromRect)
      return
    }

    // Not logged in — remember what they wanted and show auth modal
    setPendingProd(product)
    setPendingRect(fromRect)
    setAuthOpen(true)
  }, [status, addItemAuthenticated])

  // ── Remove / update ───────────────────────────────────────────────────────
  const removeItem = useCallback(async (productId: string) => {
    setItems((prev) => { const n = prev.filter((i) => i.productId !== productId); lsSave(n); return n })
    if (status === 'authenticated') {
      await fetch(`/api/cart/${productId}`, { method: 'DELETE' }).catch(() => {})
    }
  }, [status])

  const updateQty = useCallback(async (productId: string, qty: number) => {
    if (qty <= 0) { removeItem(productId); return }
    setItems((prev) => { const n = prev.map((i) => i.productId === productId ? { ...i, quantity: qty } : i); lsSave(n); return n })
    if (status === 'authenticated') {
      await fetch(`/api/cart/${productId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ quantity: qty }),
      }).catch(() => {})
    }
  }, [status, removeItem])

  const clearCart = useCallback(() => { setItems([]); lsClear() }, [])

  // ── Toggle drawer: show auth modal for guests ─────────────────────────────
  function handleToggleDrawer() {
    if (status === 'unauthenticated') {
      setAuthOpen(true)
      return
    }
    setDrawerOpen((v) => !v)
  }

  return (
    <CartContext.Provider value={{
      items, totalCount, totalPrice,
      drawerOpen, flyParams, cartIconRef,
      openDrawer:    () => setDrawerOpen(true),
      closeDrawer:   () => setDrawerOpen(false),
      toggleDrawer:  handleToggleDrawer,
      openAuthModal: () => setAuthOpen(true),
      addItem, removeItem, updateQty, clearCart,
    }}>
      {children}

      <FlyAnimation params={flyParams} targetRef={cartIconRef} />

      <AuthModal
        open={authOpen}
        onClose={() => { setAuthOpen(false) }}
        pendingProduct={pendingProd ? { title: pendingProd.title, image: pendingProd.image } : null}
      />
    </CartContext.Provider>
  )
}

// ─── Flying thumbnail animation ───────────────────────────────────────────────
function FlyAnimation({
  params,
  targetRef,
}: {
  params:    FlyParams | null
  targetRef: React.RefObject<HTMLButtonElement>
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!params || !targetRef.current) return
    const target = targetRef.current.getBoundingClientRect()
    setPos({ x: target.left + target.width / 2, y: target.top + target.height / 2 })
    const t = setTimeout(() => setPos(null), 850)
    return () => clearTimeout(t)
  }, [params, targetRef])

  if (!params || !pos) return null

  const startX = params.fromRect.left + params.fromRect.width / 2
  const startY = params.fromRect.top  + params.fromRect.height / 2
  const dx     = pos.x - startX
  const dy     = pos.y - startY

  return (
    <div
      className="fixed z-[9999] pointer-events-none"
      style={{
        left:      startX - 24,
        top:       startY - 24,
        width:     48,
        height:    48,
        animation: 'flyToCart 0.75s cubic-bezier(0.25,0.46,0.45,0.94) forwards',
        ['--fly-dx' as any]: `${dx}px`,
        ['--fly-dy' as any]: `${dy}px`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={params.imageUrl} alt=""
        className="w-12 h-12 rounded-full object-cover border-2 border-brand-400 shadow-lg" />
    </div>
  )
}
