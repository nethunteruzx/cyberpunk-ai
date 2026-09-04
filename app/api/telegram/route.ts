import { NextResponse } from 'next/server'

const PUBLIC_HANDLE = /^@[a-zA-Z0-9_]{3,32}$/
const MODES = ['username', 'group', 'channel', 'bot']

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { target?: string; mode?: string; approvePrivate?: boolean }
  const target = typeof body.target === 'string' ? body.target.trim() : ''
  if (!body.mode || !MODES.includes(body.mode)) return NextResponse.json({ error: 'Username, group, channel yoki bot rejimini tanlang.' }, { status: 400 })
  if (!PUBLIC_HANDLE.test(target)) return NextResponse.json({ error: 'Faqat Telegram public handle formatidan foydalaning: @example.' }, { status: 400 })
  if (body.mode !== 'username' && !body.approvePrivate) return NextResponse.json({ error: 'Guruh, kanal va bot tahlili uchun operator tasdig‘i kerak.', status: 'APPROVAL_REQUIRED' }, { status: 403 })
  if (!process.env.TELEGRAM_PUBLIC_API_URL) return NextResponse.json({ data: { target, type: body.mode, status: 'DEMO_SAFE', source: 'Approved provider adapter', metadata: 'Provider endpoint hali sozlanmagan', messages: 'Provider ulanmaguncha xabarlar yuklanmaydi', audit: 'READY' }, meta: { provider: 'NOT_CONFIGURED', privateScope: body.approvePrivate ? 'OPERATOR_APPROVED' : 'PUBLIC_ONLY' } })
  return NextResponse.json({ error: 'Approved Telegram provider adapter hali ulanmagan.', status: 'NOT_CONFIGURED' }, { status: 503 })
}

export async function GET() {
  return NextResponse.json({ data: { configured: Boolean(process.env.TELEGRAM_PUBLIC_API_URL), policy: 'PUBLIC_CHANNELS_ONLY', privateDiscovery: 'BLOCKED' } })
}
