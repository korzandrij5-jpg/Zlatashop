import { NextRequest, NextResponse } from 'next/server'
import { auth }   from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const order = await prisma.order.findFirst({
    where:   { id: params.id, userId: session.user.id },
    include: { items: true },
  })

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  return NextResponse.json({ order })
}
