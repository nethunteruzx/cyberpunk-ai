import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { operations } from '@/lib/db/schema'

const MAX_QUERY_LENGTH = 100
const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/i

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) return NextResponse.json({ success: false, error: 'Operator sessiyasi talab qilinadi.' }, { status: 401 })
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? ''
  if (!query || query.length > MAX_QUERY_LENGTH) return NextResponse.json({ success: false, error: 'CVE ID yoki mahsulot nomini kiriting.' }, { status: 400 })
  const normalizedQuery = query.replace(/[<>]/g, '').slice(0, MAX_QUERY_LENGTH)
  const requestId = randomUUID()
  try {
    const endpoint = CVE_PATTERN.test(normalizedQuery) ? `cveId=${encodeURIComponent(normalizedQuery.toUpperCase())}` : `keywordSearch=${encodeURIComponent(normalizedQuery)}`
    const response = await fetch(`https://services.nvd.nist.gov/rest/json/cves/2.0?${endpoint}&resultsPerPage=10`, { next: { revalidate: 300 }, headers: { accept: 'application/json' } })
    if (!response.ok) {
      await db.insert(operations).values({ id: randomUUID(), userId: session.user.id, module: 'CVE Database', action: 'NVD qidiruvi', target: normalizedQuery, status: 'failed', requestId, result: { status: response.status } })
      return NextResponse.json({ success: false, error: 'NVD xizmati vaqtincha mavjud emas.', requestId }, { status: 502 })
    }
    const payload = await response.json()
    const data = Array.isArray(payload.vulnerabilities) ? payload.vulnerabilities : []
    await db.insert(operations).values({ id: randomUUID(), userId: session.user.id, module: 'CVE Database', action: 'NVD qidiruvi', target: normalizedQuery, status: 'completed', requestId, result: { total: payload.totalResults ?? 0, returned: data.length } })
    return NextResponse.json({ success: true, data, meta: { total: payload.totalResults ?? 0, returned: data.length, source: 'NVD NIST', requestId } })
  } catch {
    await db.insert(operations).values({ id: randomUUID(), userId: session.user.id, module: 'CVE Database', action: 'NVD qidiruvi', target: normalizedQuery, status: 'failed', requestId, result: { reason: 'upstream_unavailable' } })
    return NextResponse.json({ success: false, error: 'CVE xizmati bilan aloqa o‘rnatilmadi.', requestId }, { status: 502 })
  }
}
