import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, desc, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { operations } from '@/lib/db/schema'

async function userId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  return session.user.id
}

export async function GET() {
  const id = await userId()
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const rows = await db.select().from(operations).where(eq(operations.userId, id)).orderBy(desc(operations.createdAt)).limit(100)
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const id = await userId()
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body.module !== 'string' || typeof body.action !== 'string') return NextResponse.json({ error: 'Invalid operation' }, { status: 400 })
  const requestId = randomUUID()
  const row = { id: randomUUID(), userId: id, module: body.module.slice(0, 80), action: body.action.slice(0, 80), target: typeof body.target === 'string' ? body.target.slice(0, 253) : null, status: 'queued', requestId, result: null }
  await db.insert(operations).values(row)
  return NextResponse.json({ data: row }, { status: 201 })
}
