import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const AUTH_REQUIRED = { error: 'Authentication required' }
const cartInclude   = { product: true } as const

// GET — fetch current user's cart
export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json(AUTH_REQUIRED, { status: 401 })

  const items = await prisma.cartItem.findMany({
    where:   { userId: session.user.id },
    include: cartInclude,
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ items })
}

// POST — add or increment item
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json(AUTH_REQUIRED, { status: 401 })

  const { productId, quantity = 1 } = await req.json()
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId: session.user.id, productId } },
  })

  const item = existing
    ? await prisma.cartItem.update({
        where:   { id: existing.id },
        data:    { quantity: existing.quantity + quantity },
        include: cartInclude,
      })
    : await prisma.cartItem.create({
        data:    { userId: session.user.id, productId, quantity },
        include: cartInclude,
      })

  return NextResponse.json({ item })
}

// DELETE — clear entire cart
export async function DELETE() {
  const session = await auth()
  if (!session) return NextResponse.json(AUTH_REQUIRED, { status: 401 })

  await prisma.cartItem.deleteMany({ where: { userId: session.user.id } })
  return NextResponse.json({ ok: true })
}
