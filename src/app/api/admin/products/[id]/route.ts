import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// PATCH — update product data and/or styles
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await req.json()

    // Serialize nested objects to JSON strings for SQLite storage
    const data: Record<string, unknown> = { ...body }
    if (data.specs && typeof data.specs === 'object') {
      data.specs = JSON.stringify(data.specs)
    }
    if (data.styles && typeof data.styles === 'object') {
      data.styles = JSON.stringify(data.styles)
    }

    const product = await prisma.product.update({
      where: { id: params.id },
      data,
    })
    return NextResponse.json({ product })
  } catch (err: any) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    return NextResponse.json({ error: err.message }, { status: 400 })
  }
}

// DELETE
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    await prisma.product.delete({ where: { id: params.id } })
    return NextResponse.json({ message: 'Product deleted' })
  } catch (err: any) {
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    return NextResponse.json({ error: err.message }, { status: 400 })
  }
}
