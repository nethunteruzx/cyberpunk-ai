import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { eq, desc } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { cases } from '@/lib/db/schema'

async function getUser() { const session = await auth.api.getSession({ headers: await headers() }); return session?.user?.id ?? null }
export async function GET() { const userId = await getUser(); if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); return NextResponse.json({ data: await db.select().from(cases).where(eq(cases.userId, userId)).orderBy(desc(cases.updatedAt)) }) }
export async function POST(request: Request) { const userId = await getUser(); if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); const body = await request.json().catch(() => null); if (!body || typeof body.title !== 'string' || !body.title.trim()) return NextResponse.json({ error: 'Invalid case' }, { status: 400 }); const now = new Date(); const row = { id: randomUUID(), userId, title: body.title.trim().slice(0, 160), status: 'open', createdAt: now, updatedAt: now }; await db.insert(cases).values(row); return NextResponse.json({ data: row }, { status: 201 }) }
