'use client'

import { useState } from 'react'
import ProductCard from '@/components/product/ProductCard'
import type { Product, CardStyles } from '@/types'

interface Props {
  initialProduct: Product
  onSave:  (updated: Product) => void
  onClose: () => void
}

const SHADOW_OPTIONS  = ['none', 'sm', 'md', 'lg', 'xl'] as const
const WEIGHT_OPTIONS  = ['normal', 'medium', 'semibold', 'bold'] as const
const RADIUS_OPTIONS  = ['0px', '4px', '8px', '12px', '16px', '24px'] as const

export default function CardEditor({ initialProduct, onSave, onClose }: Props) {
  const [product, setProduct] = useState<Product>(initialProduct)
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')

  function updateField(field: keyof Product, value: any) {
    setProduct((p) => ({ ...p, [field]: value }))
  }

  function updateStyle(key: keyof CardStyles, value: string) {
    setProduct((p) => ({
      ...p,
      styles: { ...p.styles, [key]: value },
    }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          title:       product.title,
          description: product.description,
          category:    product.category,
          price:       product.price,
          badge:       product.badge,
          image:       product.image,
          inStock:     product.inStock,
          featured:    product.featured,
          specs:       product.specs,
          styles:      product.styles,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error || 'Save failed.')
      } else {
        onSave(product)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-stretch overflow-hidden">
      <div className="bg-white w-full flex flex-col lg:flex-row max-h-screen overflow-hidden">

        {/* ── Left panel: Controls ───────────────────────── */}
        <div className="lg:w-[420px] shrink-0 overflow-y-auto border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="sticky top-0 bg-white z-10 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Visual Card Editor</h2>
              <p className="text-xs text-gray-500">Changes preview in real time →</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
              aria-label="Close editor"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-6 space-y-6 flex-1">

            {/* Product Data */}
            <section>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Product Data
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Title</label>
                  <input
                    value={product.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Description</label>
                  <textarea
                    value={product.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    rows={3}
                    className="input-field text-sm resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Category</label>
                    <input
                      value={product.category}
                      onChange={(e) => updateField('category', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={product.price}
                      onChange={(e) => updateField('price', parseFloat(e.target.value) || 0)}
                      className="input-field text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Badge text</label>
                    <input
                      value={product.badge ?? ''}
                      onChange={(e) => updateField('badge', e.target.value || null)}
                      placeholder="e.g. Sale, New, Hot"
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Image URL</label>
                    <input
                      value={product.image}
                      onChange={(e) => updateField('image', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={product.inStock}
                      onChange={(e) => updateField('inStock', e.target.checked)}
                      className="rounded text-brand-500"
                    />
                    <span className="text-sm text-gray-700">In Stock</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={product.featured}
                      onChange={(e) => updateField('featured', e.target.checked)}
                      className="rounded text-brand-500"
                    />
                    <span className="text-sm text-gray-700">Featured</span>
                  </label>
                </div>
              </div>
            </section>

            {/* Visual Styles */}
            <section>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Card Styling
              </h3>
              <div className="space-y-3">
                {/* Colors */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: 'bgColor' as keyof CardStyles,     label: 'Background' },
                    { key: 'textColor' as keyof CardStyles,   label: 'Text'       },
                    { key: 'accentColor' as keyof CardStyles, label: 'Accent'     },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-xs font-medium text-gray-600 block mb-1">{label}</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={product.styles[key] as string}
                          onChange={(e) => updateStyle(key, e.target.value)}
                          className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={product.styles[key] as string}
                          onChange={(e) => updateStyle(key, e.target.value)}
                          className="input-field text-xs font-mono"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Border radius */}
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Border Radius</label>
                  <div className="flex flex-wrap gap-1.5">
                    {RADIUS_OPTIONS.map((r) => (
                      <button
                        key={r}
                        onClick={() => updateStyle('borderRadius', r)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                          product.styles.borderRadius === r
                            ? 'bg-brand-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shadow */}
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Shadow</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SHADOW_OPTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => updateStyle('shadow', s)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                          product.styles.shadow === s
                            ? 'bg-brand-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font weight */}
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Title Font Weight</label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEIGHT_OPTIONS.map((w) => (
                      <button
                        key={w}
                        onClick={() => updateStyle('fontWeight', w)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                          product.styles.fontWeight === w
                            ? 'bg-brand-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Specs editor */}
            <section>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Specifications
              </h3>
              <div className="space-y-2">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    <input
                      defaultValue={key}
                      onBlur={(e) => {
                        const newKey = e.target.value.trim()
                        if (!newKey || newKey === key) return
                        const specs = { ...product.specs }
                        const val = specs[key]
                        delete specs[key]
                        specs[newKey] = val
                        updateField('specs', specs)
                      }}
                      className="input-field text-xs w-32 shrink-0"
                      placeholder="Key"
                    />
                    <input
                      value={String(value)}
                      onChange={(e) => {
                        updateField('specs', { ...product.specs, [key]: e.target.value })
                      }}
                      className="input-field text-xs flex-1"
                      placeholder="Value"
                    />
                    <button
                      onClick={() => {
                        const specs = { ...product.specs }
                        delete specs[key]
                        updateField('specs', specs)
                      }}
                      className="text-red-400 hover:text-red-600 transition-colors shrink-0"
                      aria-label="Remove spec"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => updateField('specs', { ...product.specs, '': '' })}
                  className="text-xs text-brand-600 hover:text-brand-800 font-medium transition-colors flex items-center gap-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add spec
                </button>
              </div>
            </section>
          </div>

          {/* Sticky save footer */}
          <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center gap-3">
            {error && (
              <p className="text-xs text-red-500 flex-1">{error}</p>
            )}
            <button onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Saving…
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </div>

        {/* ── Right panel: Live Preview ───────────────────── */}
        <div className="flex-1 bg-gray-100 flex flex-col overflow-hidden">
          <div className="px-6 py-4 bg-white border-b border-gray-200">
            <p className="text-sm font-medium text-gray-700">
              Live Preview
            </p>
            <p className="text-xs text-gray-400">This is exactly how the card appears in the catalog</p>
          </div>
          <div className="flex-1 overflow-y-auto p-8 flex items-start justify-center">
            <div className="w-72">
              <ProductCard product={product} preview />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
