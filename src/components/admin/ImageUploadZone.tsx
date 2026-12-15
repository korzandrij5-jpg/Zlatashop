'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

interface Props {
  onUploadComplete: (product: any) => void
  onError: (msg: string) => void
}

export default function ImageUploadZone({ onUploadComplete, onError }: Props) {
  const [uploading, setUploading] = useState(false)
  const [preview,   setPreview]   = useState<string | null>(null)
  const [step,      setStep]      = useState<'idle' | 'preview' | 'analyzing' | 'done'>('idle')

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    // Local preview
    const previewUrl = URL.createObjectURL(file)
    setPreview(previewUrl)
    setStep('preview')

    // Auto-submit after short delay so user sees the preview
    await new Promise((r) => setTimeout(r, 600))
    setStep('analyzing')
    setUploading(true)

    const formData = new FormData()
    formData.append('image', file)

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body:   formData,
      })
      const data = await res.json()

      if (!res.ok) {
        onError(data.error || 'Upload failed.')
        setStep('idle')
        setPreview(null)
      } else {
        setStep('done')
        onUploadComplete(data.product)
      }
    } catch {
      onError('Network error. Please try again.')
      setStep('idle')
      setPreview(null)
    } finally {
      setUploading(false)
    }
  }, [onUploadComplete, onError])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: uploading,
  })

  function reset() {
    setStep('idle')
    setPreview(null)
  }

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-xl transition-all cursor-pointer overflow-hidden
          ${isDragActive ? 'border-brand-400 bg-brand-50' : 'border-gray-300 hover:border-brand-300 hover:bg-gray-50'}
          ${uploading ? 'pointer-events-none opacity-70' : ''}
        `}
        style={{ minHeight: 180 }}
      >
        <input {...getInputProps()} />

        {step === 'idle' && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-14 h-14 bg-brand-50 rounded-full flex items-center justify-center mb-3">
              <svg className="w-7 h-7 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">
              {isDragActive ? 'Drop image here' : 'Drag & drop a product image'}
            </p>
            <p className="text-xs text-gray-400 mt-1">or click to browse — JPG, PNG, WebP up to 10MB</p>
          </div>
        )}

        {step === 'preview' && preview && (
          <div className="flex items-center justify-center py-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Preview" className="max-h-32 rounded-lg object-contain" />
          </div>
        )}

        {step === 'analyzing' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Preview" className="max-h-24 rounded-lg object-contain opacity-60" />
            )}
            <div className="flex items-center gap-2 text-sm text-brand-600 font-medium">
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              AI is analyzing your product image…
            </div>
            <p className="text-xs text-gray-400">This takes a few seconds</p>
          </div>
        )}

        {step === 'done' && (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-green-700">Product created!</p>
          </div>
        )}
      </div>

      {step !== 'idle' && (
        <button onClick={reset} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
          ↩ Upload another image
        </button>
      )}
    </div>
  )
}
