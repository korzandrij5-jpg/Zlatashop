import { Suspense } from 'react'
import { prisma } from '@/lib/prisma'
import ProductCard from '@/components/product/ProductCard'
import FilterBar from '@/components/product/FilterBar'
import type { Product, SearchFilters, CardStyles, ProductSpecs } from '@/types'

// Map Prisma product to our typed Product
function mapProduct(p: any): Product {
  let specs: ProductSpecs = {}
  let styles: CardStyles = {
    bgColor: '#ffffff', textColor: '#111111', accentColor: '#e91e63',
    borderRadius: '12px', shadow: 'md', fontWeight: 'normal',
  }
  try { specs  = JSON.parse(p.specs)  } catch {}
  try { styles = JSON.parse(p.styles) } catch {}
  return {
    ...p,
    specs,
    styles,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }
}

async function getProducts(filters: SearchFilters): Promise<Product[]> {
  const { q, category, minPrice, maxPrice, sort = 'newest' } = filters

  const where: any = { AND: [] }

  if (q) {
    where.AND.push({
      OR: [
        { title:       { contains: q } },
        { description: { contains: q } },
        { category:    { contains: q } },
        { specs:       { contains: q } },
      ],
    })
  }

  if (category && category !== 'all') {
    where.AND.push({ category: { equals: category } })
  }

  if (minPrice || maxPrice) {
    const priceFilter: any = {}
    if (minPrice) priceFilter.gte = parseFloat(minPrice)
    if (maxPrice) priceFilter.lte = parseFloat(maxPrice)
    where.AND.push({ price: priceFilter })
  }

  if (where.AND.length === 0) delete where.AND

  const orderBy: any =
    sort === 'price_asc'  ? { price: 'asc' }  :
    sort === 'price_desc' ? { price: 'desc' } :
    { createdAt: 'desc' }

  const products = await prisma.product.findMany({ where, orderBy })
  return products.map(mapProduct)
}

interface PageProps {
  searchParams: SearchFilters
}

export default async function CatalogPage({ searchParams }: PageProps) {
  const products = await getProducts(searchParams)
  const q = searchParams.q ?? ''

  const hasActiveFilters = q || searchParams.category || searchParams.minPrice ||
    searchParams.maxPrice || (searchParams.sort && searchParams.sort !== 'newest')

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* Hero section — only on clean homepage */}
      {!hasActiveFilters && (
        <div className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-3">
            Premium Products,{' '}
            <span className="text-brand-500">Curated for You</span>
          </h1>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            Discover top-rated electronics, clothing, and home goods — all in one place.
          </p>
        </div>
      )}

      {/* Active search heading */}
      {q && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {products.length > 0
              ? `${products.length} result${products.length !== 1 ? 's' : ''} for "${q}"`
              : `No results for "${q}"`}
          </h2>
        </div>
      )}

      {/* Filter bar */}
      <div className="mb-6">
        <Suspense>
          <FilterBar />
        </Suspense>
      </div>

      {/* Product grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState query={q} hasFilters={!!hasActiveFilters} />
      )}
    </div>
  )
}

function EmptyState({ query, hasFilters }: { query: string; hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <svg className="w-9 h-9 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <h3 className="text-xl font-semibold text-gray-800 mb-2">
        {query ? `No products found for "${query}"` : 'No products found'}
      </h3>
      <p className="text-gray-500 mb-6 max-w-sm">
        {hasFilters
          ? 'Try clearing some filters or adjusting your search terms.'
          : 'No products are available right now. Check back soon!'}
      </p>
      <div className="flex gap-3 flex-wrap justify-center">
        <a href="/" className="btn-primary">
          Clear filters &amp; browse all
        </a>
        {query && (
          <a href={`/?q=${encodeURIComponent(query.split(' ')[0])}`} className="btn-secondary">
            Try "{query.split(' ')[0]}"
          </a>
        )}
      </div>
    </div>
  )
}
