import { NextResponse } from 'next/server'

const PUBLIC_CHAT = /^@[a-zA-Z0-9_]{5,32}$/
const BOT_ID = /^[a-z0-9-]{2,64}$/

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { botId?: string; chat?: string; message?: string; confirm?: boolean }
  if (!body.confirm) return NextResponse.json({ error: 'Explicit send confirmation is required.' }, { status: 400 })
  if (!body.botId || !BOT_ID.test(body.botId) || !body.chat || !PUBLIC_CHAT.test(body.chat)) return NextResponse.json({ error: 'Only an approved public chat handle is allowed.' }, { status: 400 })
  if (!body.message || body.message.trim().length < 1 || body.message.length > 2000) return NextResponse.json({ error: 'Message must contain 1–2000 characters.' }, { status: 400 })
  return NextResponse.json({ status: 'NOT_CONFIGURED', error: 'Telegram sending is not configured. No message was sent.' }, { status: 503 })
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => ({})) as { botId?: string; chat?: string; messageId?: string; confirm?: boolean }
  if (!body.confirm || !body.botId || !body.chat || !body.messageId) return NextResponse.json({ error: 'Bot, public chat, message ID, and confirmation are required.' }, { status: 400 })
  return NextResponse.json({ status: 'NOT_CONFIGURED', error: 'Telegram deletion is not configured. No message was deleted.' }, { status: 503 })
}
