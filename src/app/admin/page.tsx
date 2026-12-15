'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import ImageUploadZone from '@/components/admin/ImageUploadZone'
import CardEditor from '@/components/admin/CardEditor'
import type { Product, CardStyles, ProductSpecs } from '@/types'

function mapRaw(p: any): Product {
  let specs: ProductSpecs = {}
  let styles: CardStyles = {
    bgColor: '#ffffff', textColor: '#111111', accentColor: '#e91e63',
    borderRadius: '12px', shadow: 'md', fontWeight: 'normal',
  }
  try { specs  = typeof p.specs  === 'string' ? JSON.parse(p.specs)  : p.specs  } catch {}
  try { styles = typeof p.styles === 'string' ? JSON.parse(p.styles) : p.styles } catch {}
  return { ...p, specs, styles }
}

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [products,       setProducts]       = useState<Product[]>([])
  const [loading,        setLoading]        = useState(true)
  const [uploadError,    setUploadError]    = useState('')
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [deleteId,       setDeleteId]       = useState<string | null>(null)
  const [deletingId,     setDeletingId]     = useState<string | null>(null)
  const [toast,          setToast]          = useState('')

  // Guard: redirect non-admins (middleware also does this, but belt + suspenders)
  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login?callbackUrl=/admin')
    if (status === 'authenticated' && session.user.role !== 'ADMIN') router.push('/')
  }, [status, session, router])

  async function fetchProducts() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/products')
      const data = await res.json()
      setProducts((data.products ?? []).map(mapRaw))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'authenticated' && session.user.role === 'ADMIN') {
      fetchProducts()
    }
  }, [status])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  function handleUploadComplete(rawProduct: any) {
    const product = mapRaw(rawProduct)
    setProducts((prev) => [product, ...prev])
    setEditingProduct(product) // Immediately open editor
    showToast('Product created by AI! Customize it in the editor.')
  }

  function handleEditorSave(updated: Product) {
    setProducts((prev) => prev.map((p) => p.id === updated.id ? updated : p))
    setEditingProduct(null)
    showToast('Product saved successfully.')
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id))
        showToast('Product deleted.')
      }
    } finally {
      setDeletingId(null)
      setDeleteId(null)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="w-8 h-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>
    )
  }

  if (status !== 'authenticated' || session.user.role !== 'ADMIN') return null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg animate-fadeIn flex items-center gap-2">
          <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {toast}
        </div>
      )}

      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1 text-sm">Manage products, use AI to create new ones, edit card styles.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge bg-purple-100 text-purple-700 text-sm px-3 py-1">
            {session.user.name ?? session.user.email}
          </span>
          <span className="badge bg-green-100 text-green-700 text-sm px-3 py-1">
            {products.length} products
          </span>
        </div>
      </div>

      {/* AI Upload section */}
      <div className="bg-gradient-to-br from-purple-50 to-brand-50 border border-purple-100 rounded-2xl p-6 mb-8">
        <div className="flex items-start gap-4 mb-4">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">AI Product Creator</h2>
            <p className="text-sm text-gray-600 mt-0.5">
              Upload a product photo — the AI identifies it, infers specs and price, and creates a draft card
              that opens straight in the editor. Requires <code className="bg-white px-1 rounded text-xs">OPENAI_API_KEY</code> or{' '}
              <code className="bg-white px-1 rounded text-xs">GEMINI_API_KEY</code> in <code className="bg-white px-1 rounded text-xs">.env</code>.
            </p>
          </div>
        </div>

        {uploadError && (
          <div className="mb-3 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {uploadError}
          </div>
        )}

        <ImageUploadZone
          onUploadComplete={handleUploadComplete}
          onError={setUploadError}
        />
      </div>

      {/* Products table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">All Products</h2>
          <button
            onClick={fetchProducts}
            className="btn-ghost text-xs flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-8 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-14 skeleton rounded-lg" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-sm">No products yet. Upload an image above to create one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="text-left px-6 py-3 font-medium">Product</th>
                  <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">Category</th>
                  <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Price</th>
                  <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Stock</th>
                  <th className="text-right px-6 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          <Image
                            src={product.image}
                            alt={product.title}
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate max-w-[180px]">{product.title}</p>
                          {product.badge && (
                            <span className="badge bg-brand-50 text-brand-600 text-xs">{product.badge}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{product.category}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900 hidden md:table-cell">
                      ${product.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className={`badge ${product.inStock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingProduct(product)}
                          className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                          title="Edit in visual editor"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeleteId(product.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete product"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      {deleteId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm animate-fadeIn">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-gray-900 text-center mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-500 text-center mb-5">
              This permanently removes the product from the catalog. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                disabled={!!deletingId}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deletingId ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Deleting…
                  </>
                ) : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card editor modal */}
      {editingProduct && (
        <CardEditor
          initialProduct={editingProduct}
          onSave={handleEditorSave}
          onClose={() => setEditingProduct(null)}
        />
      )}
    </div>
  )
}
