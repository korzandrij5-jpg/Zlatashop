import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const q         = searchParams.get('q')?.trim()
    const category  = searchParams.get('category')
    const minPrice  = searchParams.get('minPrice')
    const maxPrice  = searchParams.get('maxPrice')
    const sort      = searchParams.get('sort') || 'newest'
    const autocomplete = searchParams.get('autocomplete') === 'true'
    const limit     = autocomplete ? 6 : undefined

    // Build where clause
    const where: Prisma.ProductWhereInput = {}
    const conditions: Prisma.ProductWhereInput[] = []

    if (q) {
      conditions.push({
        OR: [
          { title:       { contains: q } },
          { description: { contains: q } },
          { category:    { contains: q } },
          { specs:       { contains: q } },
        ],
      })
    }

    if (category && category !== 'all') {
      conditions.push({ category: { equals: category } })
    }

    if (minPrice || maxPrice) {
      const priceFilter: Prisma.FloatFilter = {}
      if (minPrice) priceFilter.gte = parseFloat(minPrice)
      if (maxPrice) priceFilter.lte = parseFloat(maxPrice)
      conditions.push({ price: priceFilter })
    }

    if (conditions.length > 0) {
      where.AND = conditions
    }

    // Build orderBy
    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' }
    if (sort === 'price_asc')  orderBy = { price: 'asc' }
    if (sort === 'price_desc') orderBy = { price: 'desc' }
    if (sort === 'newest')     orderBy = { createdAt: 'desc' }

    const products = await prisma.product.findMany({
      where,
      orderBy,
      take: limit,
      select: autocomplete
        ? { id: true, title: true, price: true, image: true, category: true }
        : undefined,
    })

    return NextResponse.json({ products })
  } catch (err) {
    console.error('Products API error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
