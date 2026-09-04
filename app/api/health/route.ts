import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ success: true, data: { status: 'operational', services: { database: Boolean(process.env.DATABASE_URL), auth: Boolean(process.env.BETTER_AUTH_SECRET), kali: Boolean(process.env.KALI_API_URL) } }, meta: { generatedAt: new Date().toISOString() } })
}
