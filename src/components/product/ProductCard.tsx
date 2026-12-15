'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { useCart } from '@/components/providers/CartProvider'
import type { Product, CardStyles } from '@/types'

const shadowMap: Record<string, string> = {
  none: '',
  sm:   'shadow-sm',
  md:   'shadow-md',
  lg:   'shadow-lg',
  xl:   'shadow-xl',
}

const fontWeightMap: Record<string, string> = {
  normal:   'font-normal',
  medium:   'font-medium',
  semibold: 'font-semibold',
  bold:     'font-bold',
}

interface Props {
  product: Product
  /** Used in admin preview — disable link navigation and cart */
  preview?: boolean
}

export default function ProductCard({ product, preview = false }: Props) {
  const { addItem } = useCart()
  const btnRef      = useRef<HTMLButtonElement>(null)
  const [added, setAdded] = useState(false)

  let styles: CardStyles = {
    bgColor:      '#ffffff',
    textColor:    '#111111',
    accentColor:  '#e91e63',
    borderRadius: '12px',
    shadow:       'md',
    fontWeight:   'normal',
  }
  try {
    if (product.styles) {
      const parsed = typeof product.styles === 'string'
        ? JSON.parse(product.styles)
        : product.styles
      styles = { ...styles, ...parsed }
    }
  } catch {}

  const shadow = shadowMap[styles.shadow] ?? 'shadow-md'
  const fw     = fontWeightMap[styles.fontWeight] ?? 'font-normal'

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault()
    if (preview) return
    const rect = btnRef.current?.getBoundingClientRect()
    addItem(product, rect)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  const cardContent = (
    <article
      className={`group relative flex flex-col overflow-hidden border border-gray-100 transition-all duration-300 hover:-translate-y-0.5 ${shadow}`}
      style={{
        backgroundColor: styles.bgColor,
        color:            styles.textColor,
        borderRadius:     styles.borderRadius,
      }}
    >
      {/* Badge */}
      {product.badge && (
        <div
          className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full text-xs font-semibold text-white"
          style={{ backgroundColor: styles.accentColor }}
        >
          {product.badge}
        </div>
      )}

      {/* Out of stock overlay */}
      {!product.inStock && (
        <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
          <span className="text-sm font-semibold text-gray-500 bg-white px-3 py-1 rounded-full border">
            Out of stock
          </span>
        </div>
      )}

      {/* Image */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-gray-50">
        <Image
          src={product.image}
          alt={product.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        {/* Category tag */}
        <span
          className="text-xs font-medium self-start px-2 py-0.5 rounded-full"
          style={{
            backgroundColor: `${styles.accentColor}18`,
            color:             styles.accentColor,
          }}
        >
          {product.category}
        </span>

        {/* Title */}
        <h3 className={`text-sm leading-snug line-clamp-2 ${fw}`} style={{ color: styles.textColor }}>
          {product.title}
        </h3>

        {/* Description */}
        <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: `${styles.textColor}99` }}>
          {product.description}
        </p>

        {/* Price + CTA */}
        <div className="flex items-center justify-between pt-1 mt-auto gap-2">
          <span className="text-lg font-bold" style={{ color: styles.accentColor }}>
            ${product.price.toFixed(2)}
          </span>

          <div className="flex items-center gap-1.5">
            {/* View details */}
            <Link
              href={`/product/${product.id}`}
              onClick={(e) => preview && e.preventDefault()}
              className="text-xs font-medium px-2 py-1.5 rounded-lg border transition-colors hover:bg-gray-50"
              style={{ borderColor: `${styles.accentColor}44`, color: styles.accentColor }}
            >
              Details
            </Link>

            {/* Add to cart */}
            <button
              ref={btnRef}
              onClick={handleAddToCart}
              disabled={!product.inStock || preview}
              className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg text-white transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
                ${added ? 'scale-95 opacity-80' : 'hover:opacity-90 active:scale-95'}
              `}
              style={{ backgroundColor: styles.accentColor }}
              aria-label="Add to cart"
            >
              {added ? (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              )}
              {added ? 'Added!' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )

  if (preview) return cardContent

  return (
    <div className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 rounded-xl">
      {cardContent}
    </div>
  )
}
