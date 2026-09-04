import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'

const blocked = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|::1|fc|fd)/i

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) return NextResponse.json({ error: 'Operator sessiyasi talab qilinadi.' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const raw = typeof body.target === 'string' ? body.target.trim() : ''
  if (!raw || raw.length > 253) return NextResponse.json({ error: 'Domen yoki HTTPS manzilini kiriting.' }, { status: 400 })
  const url = raw.includes('://') ? raw : `https://${raw}`
  let parsed: URL
  try { parsed = new URL(url) } catch { return NextResponse.json({ error: 'Manzil formati noto‘g‘ri.' }, { status: 400 }) }
  if (!['http:', 'https:'].includes(parsed.protocol) || blocked.test(parsed.hostname)) return NextResponse.json({ error: 'Faqat ruxsatli public HTTP/HTTPS aktivlari mumkin.' }, { status: 403 })
  const started = Date.now()
  try {
    const response = await fetch(parsed, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Cyberpunk-Yadro-Monitor/1.0' }, cache: 'no-store' })
    return NextResponse.json({ data: { url: parsed.toString(), hostname: parsed.hostname, protocol: parsed.protocol.replace(':', '').toUpperCase(), method: 'HEAD', status: response.status, responseTimeMs: Date.now() - started, contentLength: response.headers.get('content-length') ?? 'Noma’lum', server: response.headers.get('server') ?? 'Noma’lum', tls: parsed.protocol === 'https:' ? 'TLS orqali himoyalangan' : 'TLS mavjud emas', checkedAt: new Date().toISOString() } })
  } catch { return NextResponse.json({ error: 'Aktivga ulanish yoki tekshiruv vaqti tugadi.' }, { status: 504 }) }
}
