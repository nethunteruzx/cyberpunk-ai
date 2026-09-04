import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, desc, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { evidence } from '@/lib/db/schema'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user?.id ?? null
}

export async function GET() {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const rows = await db.select().from(evidence).where(eq(evidence.userId, userId)).orderBy(desc(evidence.createdAt)).limit(100)
  return NextResponse.json({ data: rows })
}

export async function POST(request: Request) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body.title !== 'string' || typeof body.kind !== 'string' || typeof body.sha256 !== 'string') return NextResponse.json({ error: 'title, kind and sha256 are required' }, { status: 400 })
  if (!/^[a-f0-9]{64}$/i.test(body.sha256)) return NextResponse.json({ error: 'sha256 must be a 64-character hex digest' }, { status: 400 })
  const row = { id: randomUUID(), userId, caseId: typeof body.caseId === 'string' ? body.caseId.slice(0, 80) : null, title: body.title.trim().slice(0, 160), kind: body.kind.trim().slice(0, 40), sha256: body.sha256.toLowerCase(), sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl.slice(0, 2048) : null, notes: typeof body.notes === 'string' ? body.notes.slice(0, 2000) : null }
  await db.insert(evidence).values(row)
  return NextResponse.json({ data: row }, { status: 201 })
}

export async function DELETE(request: Request) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  await db.delete(evidence).where(and(eq(evidence.id, id), eq(evidence.userId, userId)))
  return NextResponse.json({ success: true })
}
