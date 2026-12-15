import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const COOLDOWN_SECONDS = 600 // 10 minutes

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Check cooldown
  const user = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { lastAvatarChangedAt: true },
  })

  if (user?.lastAvatarChangedAt) {
    const secondsAgo = (Date.now() - user.lastAvatarChangedAt.getTime()) / 1000
    if (secondsAgo < COOLDOWN_SECONDS) {
      const remaining = Math.ceil(COOLDOWN_SECONDS - secondsAgo)
      return NextResponse.json(
        { error: 'Cooldown active', remaining },
        { status: 429 },
      )
    }
  }

  const formData = await req.formData()
  const file = formData.get('avatar') as File | null
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 })
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large (max 5 MB)' }, { status: 400 })
  }

  const bytes    = await file.arrayBuffer()
  const buffer   = Buffer.from(bytes)
  const ext      = file.name.split('.').pop() ?? 'jpg'
  const filename = `avatar-${session.user.id}-${Date.now()}.${ext}`
  const dir      = path.join(process.cwd(), 'public', 'uploads', 'avatars')

  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, filename), buffer)

  const avatarUrl = `/uploads/avatars/${filename}`

  await prisma.user.update({
    where: { id: session.user.id },
    data:  { avatarUrl, lastAvatarChangedAt: new Date() },
  })

  return NextResponse.json({ avatarUrl })
}

// GET — return cooldown info
export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { lastAvatarChangedAt: true, avatarUrl: true },
  })

  const remaining = user?.lastAvatarChangedAt
    ? Math.max(0, Math.ceil(COOLDOWN_SECONDS - (Date.now() - user.lastAvatarChangedAt.getTime()) / 1000))
    : 0

  return NextResponse.json({ remaining, avatarUrl: user?.avatarUrl ?? null })
}
