import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { appendFile } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function logUser(email: string, password: string, role: string) {
  try {
    const filePath = path.join(process.cwd(), 'users.txt')
    const now  = new Date().toISOString().replace('T', ' ').substring(0, 19)
    const line = `[${now}] email: ${email} | password: ${password} | role: ${role}\n`
    await appendFile(filePath, line, 'utf8')
  } catch (err) {
    console.error('Failed to write users.txt:', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    // Block any attempt to register as ADMIN — only one admin exists (seeded)
    // Also block registering with the admin email directly
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } })
    if (adminCount >= 1) {
      // Check if someone is trying to use the admin email
      const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } })
      if (adminUser && email.toLowerCase() === adminUser.email.toLowerCase()) {
        return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
      }
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    const hashed = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: {
        name,
        email,
        // Role is always USER — ADMIN can never be set via registration
        role: 'USER',
        password: hashed,
      },
    })

    await logUser(email, password, 'USER')

    return NextResponse.json(
      { message: 'Account created successfully', userId: user.id },
      { status: 201 },
    )
  } catch (err) {
    console.error('Register error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
