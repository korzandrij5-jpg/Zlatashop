import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Helper: call OpenAI Vision
async function analyzeWithOpenAI(base64Image: string, mimeType: string) {
  const { default: OpenAI } = await import('openai')
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${base64Image}`, detail: 'high' },
          },
          {
            type: 'text',
            text: `You are a product catalog assistant. Analyze this product image and return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{
  "title": "exact product name and model",
  "description": "2-3 sentence marketing description highlighting key features and benefits",
  "category": "one of: Electronics, Clothing, Footwear, Home & Kitchen, Books & Reading, Sports, Beauty, Toys",
  "suggestedPrice": 99.99,
  "specs": {
    "key1": "value1",
    "key2": "value2"
  }
}
Return 3-6 key specs relevant to this product type. The suggestedPrice should be a realistic retail price in USD as a number.`,
          },
        ],
      },
    ],
    max_tokens: 1000,
  })

  const content = response.choices[0].message.content ?? ''
  // Strip markdown code fences if present
  const cleaned = content.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(cleaned)
}

// Helper: call Google Gemini Vision
async function analyzeWithGemini(base64Image: string, mimeType: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mimeType, data: base64Image } },
              {
                text: `You are a product catalog assistant. Analyze this product image and return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{
  "title": "exact product name and model",
  "description": "2-3 sentence marketing description highlighting key features and benefits",
  "category": "one of: Electronics, Clothing, Footwear, Home & Kitchen, Books & Reading, Sports, Beauty, Toys",
  "suggestedPrice": 99.99,
  "specs": {
    "key1": "value1",
    "key2": "value2"
  }
}
Return 3-6 key specs relevant to this product type. The suggestedPrice should be a realistic retail price in USD as a number.`,
              },
            ],
          },
        ],
      }),
    },
  )

  const data = await response.json()
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  const cleaned = content.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(cleaned)
}

export async function POST(req: NextRequest) {
  // Double-check auth (middleware also guards this route)
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get('image') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Use JPEG, PNG, or WebP.' }, { status: 400 })
    }

    // Save file to /public/uploads
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64Image = buffer.toString('base64')

    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })

    const ext = file.name.split('.').pop() || 'jpg'
    const filename = `product-${Date.now()}.${ext}`
    const filepath = path.join(uploadDir, filename)
    await writeFile(filepath, buffer)
    const imageUrl = `/uploads/${filename}`

    // Choose AI provider
    let aiResult: {
      title: string
      description: string
      category: string
      suggestedPrice: number
      specs: Record<string, string>
    }

    if (process.env.GEMINI_API_KEY) {
      aiResult = await analyzeWithGemini(base64Image, file.type)
    } else if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('sk-REPLACE')) {
      aiResult = await analyzeWithOpenAI(base64Image, file.type)
    } else {
      // Fallback: return a draft without AI analysis
      aiResult = {
        title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
        description: 'AI analysis unavailable — please add your OPENAI_API_KEY or GEMINI_API_KEY to .env',
        category: 'Electronics',
        suggestedPrice: 0,
        specs: {},
      }
    }

    // Save draft product to DB
    const product = await prisma.product.create({
      data: {
        title:       aiResult.title,
        description: aiResult.description,
        category:    aiResult.category,
        price:       aiResult.suggestedPrice,
        image:       imageUrl,
        specs:       JSON.stringify(aiResult.specs),
        styles:      JSON.stringify({
          bgColor:      '#ffffff',
          textColor:    '#111111',
          accentColor:  '#e91e63',
          borderRadius: '12px',
          shadow:       'md',
          fontWeight:   'normal',
        }),
        badge:    null,
        inStock:  true,
        featured: false,
      },
    })

    return NextResponse.json({ product, aiResult })
  } catch (err: any) {
    console.error('Upload/AI error:', err)
    // Distinguish JSON parse failures (bad AI response) from other errors
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'AI returned an invalid response. Try again or check your API key.' },
        { status: 502 },
      )
    }
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
