import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'

export async function POST(request: Request) {
  try {
    const { value, algorithm = 'sha256' } = await request.json()
    if (typeof value !== 'string' || value.length > 1_000_000) return NextResponse.json({ success: false, error: 'Invalid input' }, { status: 400 })
    if (!['sha256', 'sha512', 'md5'].includes(algorithm)) return NextResponse.json({ success: false, error: 'Unsupported algorithm' }, { status: 400 })
    return NextResponse.json({ success: true, data: { algorithm, digest: createHash(algorithm).update(value).digest('hex') } })
  } catch { return NextResponse.json({ success: false, error: 'Hash unavailable' }, { status: 400 }) }
}
