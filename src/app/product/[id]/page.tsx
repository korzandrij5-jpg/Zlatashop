import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import type { Product, CardStyles, ProductSpecs } from '@/types'

async function getProduct(id: string): Promise<Product | null> {
  const p = await prisma.product.findUnique({ where: { id } })
  if (!p) return null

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

export async function generateMetadata({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id)
  if (!product) return { title: 'Product Not Found' }
  return {
    title:       product.title,
    description: product.description,
    openGraph: { images: [product.image] },
  }
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id)
  if (!product) notFound()

  const { styles } = product

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-8">
        <Link href="/" className="hover:text-brand-600 transition-colors">Home</Link>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <Link
          href={`/?category=${encodeURIComponent(product.category)}`}
          className="hover:text-brand-600 transition-colors"
        >
          {product.category}
        </Link>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-gray-900 font-medium truncate max-w-xs">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* Image */}
        <div
          className="relative aspect-square rounded-2xl overflow-hidden"
          style={{ backgroundColor: styles.bgColor }}
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
          />
          {product.badge && (
            <div
              className="absolute top-4 left-4 px-3 py-1 rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: styles.accentColor }}
            >
              {product.badge}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-5">
          <div>
            <span
              className="inline-block px-3 py-1 rounded-full text-sm font-medium mb-3"
              style={{
                backgroundColor: `${styles.accentColor}18`,
                color:             styles.accentColor,
              }}
            >
              {product.category}
            </span>
            <h1 className="text-3xl font-bold text-gray-900 leading-tight mb-3">
              {product.title}
            </h1>
            <p className="text-gray-600 leading-relaxed">{product.description}</p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold" style={{ color: styles.accentColor }}>
              ${product.price.toFixed(2)}
            </span>
            {!product.inStock && (
              <span className="text-sm text-red-500 font-medium">Out of stock</span>
            )}
          </div>

          {/* CTA */}
          <button
            disabled={!product.inStock}
            className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: styles.accentColor }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            {product.inStock ? 'Add to Cart' : 'Out of Stock'}
          </button>

          {/* Specs */}
          {Object.keys(product.specs).length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                Specifications
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 rounded-lg px-3 py-2">
                    <dt className="text-xs text-gray-500 font-medium">{key}</dt>
                    <dd className="text-sm text-gray-900 font-medium mt-0.5">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Back link */}
      <div className="mt-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to catalog
        </Link>
      </div>
    </div>
  )
}
