import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'

const PUBLIC_HANDLE = /^@[a-zA-Z0-9_]{3,32}$/
const MODES = ['username', 'group', 'channel', 'bot'] as const
const api = (method: string) => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`

type TelegramResponse = { ok: boolean; result?: Record<string, unknown>; description?: string }

async function telegram(method: string, body: Record<string, unknown> = {}) {
  const response = await fetch(api(method), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' })
  return await response.json() as TelegramResponse
}

export async function POST(request: Request) {
  const requestId = randomUUID()
  if (!process.env.TELEGRAM_BOT_TOKEN) return NextResponse.json({ error: 'TELEGRAM_BOT_TOKEN sozlanmagan.', status: 'NOT_CONFIGURED', requestId }, { status: 503 })
  const body = await request.json().catch(() => ({})) as { target?: string; mode?: string; approvePrivate?: boolean }
  const target = typeof body.target === 'string' ? body.target.trim() : ''
  if (!body.mode || !MODES.includes(body.mode as typeof MODES[number])) return NextResponse.json({ error: 'Username, group, channel yoki bot rejimini tanlang.', requestId }, { status: 400 })
  if (!PUBLIC_HANDLE.test(target)) return NextResponse.json({ error: 'Faqat Telegram public handle formatidan foydalaning: @example.', requestId }, { status: 400 })
  if (body.mode !== 'username' && !body.approvePrivate) return NextResponse.json({ error: 'Guruh, kanal va bot tahlili uchun operator tasdig‘i kerak.', status: 'APPROVAL_REQUIRED', requestId }, { status: 403 })
  const mode = body.mode as typeof MODES[number]
  const result = mode === 'bot' ? await telegram('getMe') : await telegram('getChat', { chat_id: target })
  if (!result.ok || !result.result) return NextResponse.json({ error: result.description ?? 'Telegram API targetni topmadi.', status: 'TELEGRAM_API_ERROR', requestId }, { status: 502 })
  const entity = result.result
  let memberCount: unknown = null
  if (mode === 'group' || mode === 'channel') { const count = await telegram('getChatMemberCount', { chat_id: target }); memberCount = count.ok ? count.result : null }
  return NextResponse.json({ data: { target, type: mode, status: 'LIVE', source: 'Telegram Bot API', requestId, metadata: entity, memberCount, messages: 'Bot API historical message searchni bermaydi; kanal postlari webhook orqali yig‘iladi.', privateScope: body.approvePrivate ? 'OPERATOR_APPROVED' : 'PUBLIC_ONLY' }, meta: { provider: 'TELEGRAM_BOT_API', fetchedAt: new Date().toISOString() } })
}

export async function GET() { return NextResponse.json({ data: { configured: Boolean(process.env.TELEGRAM_BOT_TOKEN), provider: 'TELEGRAM_BOT_API', policy: 'PUBLIC_AND_OPERATOR_APPROVED', messages: 'Webhook collection required for live incoming messages' } }) }
