import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const AUTH_REQUIRED = { error: 'Authentication required' }

// PATCH — update quantity
export async function PATCH(
  req: NextRequest,
  { params }: { params: { productId: string } },
) {
  const session = await auth()
  if (!session) return NextResponse.json(AUTH_REQUIRED, { status: 401 })

  const { quantity } = await req.json()
  if (typeof quantity !== 'number' || quantity < 1) {
    return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })
  }

  try {
    const item = await prisma.cartItem.update({
      where: { userId_productId: { userId: session.user.id, productId: params.productId } },
      data:  { quantity },
    })
    return NextResponse.json({ item })
  } catch {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 })
  }
}

// DELETE — remove one item
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { productId: string } },
) {
  const session = await auth()
  if (!session) return NextResponse.json(AUTH_REQUIRED, { status: 401 })

  await prisma.cartItem.deleteMany({
    where: { userId: session.user.id, productId: params.productId },
  })
  return NextResponse.json({ ok: true })
}
