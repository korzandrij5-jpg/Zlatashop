import { NextRequest, NextResponse } from 'next/server'
import { auth }   from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET — user's own orders
export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const orders = await prisma.order.findMany({
    where:   { userId: session.user.id },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ orders })
}

// POST — place a new order from current cart
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { shipping, payment } = await req.json()

  // Validate required shipping fields
  if (!shipping?.firstName || !shipping?.lastName || !shipping?.address || !shipping?.city || !shipping?.email) {
    return NextResponse.json({ error: 'All shipping fields are required' }, { status: 400 })
  }

  // Load cart
  const cartItems = await prisma.cartItem.findMany({
    where:   { userId: session.user.id },
    include: { product: true },
  })

  if (cartItems.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  const total = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0)

  // Create order
  const order = await prisma.order.create({
    data: {
      userId:   session.user.id,
      total,
      shipping: JSON.stringify(shipping),
      payment:  payment ?? 'card',
      status:   'PENDING',
      items: {
        create: cartItems.map((i) => ({
          productId: i.productId,
          title:     i.product.title,
          image:     i.product.image,
          price:     i.product.price,
          quantity:  i.quantity,
        })),
      },
    },
    include: { items: true },
  })

  // Clear cart
  await prisma.cartItem.deleteMany({ where: { userId: session.user.id } })

  return NextResponse.json({ order }, { status: 201 })
}
