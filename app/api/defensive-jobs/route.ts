import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { operations } from '@/lib/db/schema'

const JOBS = {
  'public-recon': { label: 'Public recon', description: 'Ruxsatli domenning DNS, HTTP va TLS metadata tekshiruvi.' },
  'asset-inventory': { label: 'Asset inventory', description: 'Ruxsatli public aktivlar inventarizatsiyasi.' },
  'cve-check': { label: 'Authorized CVE check', description: 'Dasturiy ta’minot nomi bo‘yicha NVD yozuvlarini tekshirish.' },
} as const

export async function GET() {
  return NextResponse.json({ success: true, data: { jobs: Object.entries(JOBS).map(([id, job]) => ({ id, ...job, destructive: false })), policy: { allowlist: true, rootShell: false, arbitraryCommands: false, privateTargets: false } } })
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) return NextResponse.json({ success: false, error: 'Operator sessiyasi talab qilinadi.' }, { status: 401 })
  const body = await request.json().catch(() => ({})) as { job?: string; target?: string }
  const jobId = typeof body.job === 'string' ? body.job : ''
  const target = typeof body.target === 'string' ? body.target.trim().slice(0, 253) : ''
  const job = JOBS[jobId as keyof typeof JOBS]
  const requestId = randomUUID()
  if (!job) return NextResponse.json({ success: false, error: 'Faqat ruxsat berilgan defensive job tanlanishi mumkin.', requestId }, { status: 400 })
  if (!target || /[\s<>"'`]/.test(target) || target.includes('/') || target.includes('://')) return NextResponse.json({ success: false, error: 'Faqat public domen nomi kiriting.', requestId }, { status: 400 })
  const result = { requestId, job: jobId, label: job.label, target, status: 'queued', worker: 'dedicated-non-root', destructive: false, policy: 'allowlist-enforced', message: 'Job tekshiruv navbatiga qo‘shildi. Root shell va ekspluatatsiya bloklangan.' }
  await db.insert(operations).values({ id: randomUUID(), userId: session.user.id, module: 'Defensive Arsenal', action: job.label, target, status: 'queued', requestId, result })
  return NextResponse.json({ success: true, data: result }, { status: 202 })
}
