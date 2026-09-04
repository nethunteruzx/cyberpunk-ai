import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { targets } from '@/lib/db/schema'

async function getUser() { const session = await auth.api.getSession({ headers: await headers() }); return session?.user?.id ?? null }
export async function GET() { const userId = await getUser(); if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); return NextResponse.json({ data: await db.select().from(targets).where(eq(targets.userId, userId)) }) }
export async function DELETE(request: Request) { const userId = await getUser(); if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); const id = new URL(request.url).searchParams.get('id'); if (!id) return NextResponse.json({ error: 'Missing target id' }, { status: 400 }); const result = await db.delete(targets).where(and(eq(targets.id, id), eq(targets.userId, userId))); return NextResponse.json({ ok: true, id }) }
export async function POST(request: Request) { const userId = await getUser(); if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); const body = await request.json().catch(() => null); if (!body || typeof body.value !== 'string' || !/^(domain|ip|url|channel|username|email|handle)$/.test(body.kind)) return NextResponse.json({ error: 'Invalid target' }, { status: 400 }); const row = { id: randomUUID(), userId, value: body.value.trim().slice(0, 253), kind: body.kind, authorized: body.authorized === true }; await db.insert(targets).values(row); return NextResponse.json({ data: row }, { status: 201 }) }
