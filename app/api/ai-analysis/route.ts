import { generateText, gateway } from 'ai'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { randomUUID } from 'node:crypto'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { operations } from '@/lib/db/schema'

const SYSTEM = `You are a defensive cybersecurity analysis agent. Analyze only the user-supplied authorized evidence. Never invent facts, infer private data, provide exploit code, credentials, malware, evasion, or instructions to access systems. Separate verified facts from hypotheses, cite evidence excerpts, identify uncertainty, and give safe defensive next steps. If evidence is insufficient, say so clearly.`

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized operator session.' }, { status: 401 })
    const body = await request.json().catch(() => ({}))
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
    const evidence = typeof body.evidence === 'string' ? body.evidence.trim() : ''
    const modes = ['triage', 'threat brief', 'timeline reconstruction', 'risk prioritization'] as const
    const mode = modes.includes(body.mode) ? body.mode : 'triage'
    const allowedProviders = ['gateway', 'xai', 'openai', 'gemini', 'anthropic', 'deepseek', 'mistral', 'cohere', 'perplexity', 'qwen', 'custom'] as const
    const provider = allowedProviders.includes(body.provider) ? body.provider : 'gateway'
    const sessionKey = request.headers.get('x-provider-key')?.trim() || process.env.AI_GATEWAY_API_KEY
    if (provider !== 'gateway' && !sessionKey) return NextResponse.json({ error: 'This provider requires an API key for the current session.' }, { status: 401 })
    if (!prompt || !evidence) return NextResponse.json({ error: 'Question and verified evidence are required.' }, { status: 400 })
    if (prompt.length > 4000 || evidence.length > 12000) return NextResponse.json({ error: 'Input exceeds the safe analysis limit.' }, { status: 413 })
    const requestId = randomUUID()
    const audit = async (status: string, result: unknown = null) => { await db.insert(operations).values({ id: randomUUID(), userId: session.user.id, module: 'AI Analysis', action: `${provider} / ${mode}`, target: null, status, requestId, result }) }
    const fullPrompt = `${SYSTEM}\n\nMode: ${mode}\nQuestion: ${prompt}\nVerified evidence:\n${evidence}`
    const providedKey = request.headers.get('x-provider-key')?.trim()
    if (providedKey && provider !== 'gateway') {
      const gatewayModels: Record<string, string> = { xai: 'xai/grok-3-mini', anthropic: 'anthropic/claude-sonnet-4.5', deepseek: 'deepseek/deepseek-chat', mistral: 'mistral/mistral-large', cohere: 'cohere/command-r-plus', perplexity: 'perplexity/sonar', qwen: 'qwen/qwen-plus' }
      if (provider !== 'openai' && provider !== 'gemini' && provider !== 'xai') {
        const result = await generateText({ model: gateway(gatewayModels[provider] ?? 'openai/gpt-4o-mini'), prompt: fullPrompt, maxOutputTokens: 1200, temperature: 0.1 })
        await audit('completed', { provider, mode, output: result.text.slice(0, 2000) })
        return NextResponse.json({ text: result.text, usage: result.usage, requestId })
      }
      const endpoint = provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : provider === 'xai' ? 'https://api.x.ai/v1/chat/completions' : 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
      const model = provider === 'openai' ? 'gpt-4o-mini' : provider === 'xai' ? 'grok-3-mini' : 'gemini-2.0-flash'
      const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${providedKey}` }, body: JSON.stringify({ model, messages: [{ role: 'user', content: fullPrompt }], max_tokens: 1200, temperature: 0.1 }) })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) return NextResponse.json({ error: payload?.error?.message ?? 'AI Gateway rejected the supplied key.' }, { status: 502 })
      const text = payload?.choices?.[0]?.message?.content ?? 'No response returned.'
      await audit('completed', { provider, mode, output: text.slice(0, 2000) })
      return NextResponse.json({ text, requestId })
    }
    const result = await generateText({ model: gateway('anthropic/claude-sonnet-4.6'), system: SYSTEM, prompt: `Mode: ${mode}\nQuestion: ${prompt}\nVerified evidence:\n${evidence}`, maxOutputTokens: 1200, temperature: 0.1 })
    await audit('completed', { provider, mode, output: result.text.slice(0, 2000) })
        return NextResponse.json({ text: result.text, usage: result.usage, requestId })
  } catch (error) {
    console.error('[v0] AI analysis failed:', error)
    return NextResponse.json({ error: 'AI provider unavailable or request rejected.' }, { status: 503 })
  }
}
