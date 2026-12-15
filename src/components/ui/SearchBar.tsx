'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import type { AutocompleteResult } from '@/types'

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export default function SearchBar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [results, setResults] = useState<AutocompleteResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedQuery = useDebounce(query, 300)

  // Fetch autocomplete results
  useEffect(() => {
    if (!debouncedQuery.trim() || debouncedQuery.trim().length < 2) {
      setResults([])
      setOpen(false)
      return
    }

    let cancelled = false
    setLoading(true)

    fetch(`/api/products?q=${encodeURIComponent(debouncedQuery.trim())}&autocomplete=true`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setResults(data.products ?? [])
          setOpen(true)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [debouncedQuery])

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setOpen(false)
    router.push(`/?q=${encodeURIComponent(query.trim())}`)
    inputRef.current?.blur()
  }

  function handleSelect(title: string) {
    setQuery(title)
    setOpen(false)
    router.push(`/?q=${encodeURIComponent(title)}`)
  }

  function handleClear() {
    setQuery('')
    setResults([])
    setOpen(false)
    router.push('/')
    inputRef.current?.focus()
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative">
        {/* Search icon */}
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>

        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search products…"
          autoComplete="off"
          className="w-full pl-9 pr-8 py-2 text-sm bg-gray-100 hover:bg-gray-200 focus:bg-white border border-transparent focus:border-brand-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-200 transition-all"
          aria-label="Search products"
        />

        {/* Clear button */}
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label="Clear search"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </form>

      {/* Autocomplete dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-fadeIn">
          {loading && (
            <div className="px-4 py-3 flex items-center gap-2 text-sm text-gray-500">
              <svg className="w-4 h-4 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Searching…
            </div>
          )}

          {!loading && results.length === 0 && debouncedQuery.trim().length >= 2 && (
            <div className="px-4 py-3 text-sm text-gray-500">
              No products match "<strong>{debouncedQuery}</strong>"
            </div>
          )}

          {!loading && results.length > 0 && (
            <>
              <ul>
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => handleSelect(item.title)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                        <p className="text-xs text-gray-500">
                          <span className="text-brand-600 font-medium">${item.price.toFixed(2)}</span>
                          {' · '}
                          {item.category}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              {/* View all */}
              <div className="border-t border-gray-100">
                <Link
                  href={`/?q=${encodeURIComponent(debouncedQuery.trim())}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between px-4 py-2.5 text-sm text-brand-600 hover:bg-brand-50 transition-colors font-medium"
                >
                  <span>View all results for "{debouncedQuery}"</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
