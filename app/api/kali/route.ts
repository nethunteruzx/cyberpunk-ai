import { NextResponse } from 'next/server'

export async function GET() {
  const configured = Boolean(process.env.KALI_API_URL && process.env.KALI_API_KEY)
  return NextResponse.json({ success: true, data: { configured, mode: configured ? 'approved-api-worker' : 'not-configured', permissions: ['recon-basics', 'package-inventory', 'authorized-cve-checks'], denied: ['root-shell', 'arbitrary-commands', 'exploit-execution', 'private-targets'], note: 'Credentials are server-side only; this status route never exposes secrets.' } })
}
