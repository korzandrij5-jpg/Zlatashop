'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

const CATEGORIES = [
  'Electronics',
  'Clothing',
  'Footwear',
  'Home & Kitchen',
  'Books & Reading',
  'Sports',
  'Beauty',
  'Toys',
]

const SORT_OPTIONS = [
  { value: 'newest',    label: 'Newest'             },
  { value: 'relevance', label: 'Relevance'           },
  { value: 'price_asc', label: 'Price: Low to High'  },
  { value: 'price_desc', label: 'Price: High to Low' },
]

export default function FilterBar() {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()

  const [category, setCategory] = useState(searchParams.get('category') ?? '')
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '')
  const [sort,     setSort]     = useState(searchParams.get('sort') ?? 'newest')
  const [open,     setOpen]     = useState(false)

  // Sync with URL on external navigation (e.g. footer links)
  useEffect(() => {
    setCategory(searchParams.get('category') ?? '')
    setMinPrice(searchParams.get('minPrice') ?? '')
    setMaxPrice(searchParams.get('maxPrice') ?? '')
    setSort(searchParams.get('sort') ?? 'newest')
  }, [searchParams])

  function buildUrl(overrides: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    const merged = {
      q:        searchParams.get('q') ?? '',
      category,
      minPrice,
      maxPrice,
      sort,
      ...overrides,
    }
    Object.entries(merged).forEach(([k, v]) => {
      if (v) params.set(k, v)
      else params.delete(k)
    })
    return `${pathname}?${params.toString()}`
  }

  function apply(overrides: Record<string, string> = {}) {
    router.push(buildUrl(overrides), { scroll: false })
  }

  function clearAll() {
    setCategory('')
    setMinPrice('')
    setMaxPrice('')
    setSort('newest')
    const q = searchParams.get('q')
    router.push(q ? `/?q=${q}` : '/', { scroll: false })
  }

  const hasFilters = category || minPrice || maxPrice || (sort && sort !== 'newest')

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          <span className="text-sm font-semibold text-gray-700">Filters & Sort</span>
          {hasFilters && (
            <span className="badge bg-brand-100 text-brand-700 text-xs">Active</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              onClick={clearAll}
              className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
            >
              Clear all
            </button>
          )}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden btn-ghost text-xs"
          >
            {open ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {/* Controls — always visible on md+, toggleable on mobile */}
      <div className={`${open ? 'block' : 'hidden'} md:block space-y-4`}>

        {/* Sort */}
        <div>
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1.5">
            Sort by
          </label>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              apply({ sort: e.target.value })
            }}
            className="input-field text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Category pills */}
        <div>
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1.5">
            Category
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => { setCategory(''); apply({ category: '' }) }}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                !category
                  ? 'bg-brand-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => { setCategory(cat); apply({ category: cat }) }}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-brand-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Price range */}
        <div>
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1.5">
            Price Range (USD)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              onBlur={() => apply({ minPrice })}
              placeholder="Min"
              min="0"
              className="input-field text-sm w-24"
            />
            <span className="text-gray-400 text-sm">—</span>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              onBlur={() => apply({ maxPrice })}
              placeholder="Max"
              min="0"
              className="input-field text-sm w-24"
            />
            <button
              onClick={() => apply({ minPrice, maxPrice })}
              className="btn-primary text-xs py-1.5 px-3"
            >
              Go
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
