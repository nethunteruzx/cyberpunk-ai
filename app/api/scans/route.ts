import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { validateTarget } from '@/lib/security/target'

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ success: false, error: 'Operator sessiyasi talab qilinadi.' }, { status: 401 })
    const body = await request.json().catch(() => ({}))
    const target = validateTarget(String(body?.target ?? ''))
    const type = String(body?.type ?? 'surface')
    if (!['surface', 'dns', 'headers'].includes(type)) return NextResponse.json({ success: false, error: 'Unsupported scan type' }, { status: 400 })
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    try {
      const startedAt = Date.now()
      const response = await fetch(`https://${target}`, { signal: controller.signal, redirect: 'manual', headers: { 'user-agent': 'Cyberpunk-Yadro-Monitor/1.0' } })
      const headersToReport = ['server', 'content-type', 'content-length', 'strict-transport-security', 'content-security-policy', 'x-frame-options']
      return NextResponse.json({ success: true, data: { target, type, status: response.status, method: 'GET', responseTimeMs: Date.now() - startedAt, protocol: 'HTTPS', tls: 'TLS encrypted transport', contentLength: response.headers.get('content-length') ?? 'not-present', headers: Object.fromEntries(headersToReport.map((key) => [key, response.headers.get(key) ?? 'not-present'])) }, meta: { generatedAt: new Date().toISOString(), scope: 'authorized public assets only' } })
    } finally { clearTimeout(timeout) }
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Scan unavailable' }, { status: 400 })
  }
}
