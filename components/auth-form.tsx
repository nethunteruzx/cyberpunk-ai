'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AuthForm({ mode = 'sign-in' }: { mode?: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true); setError('')
    const endpoint = mode === 'sign-up' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email'
    const body = mode === 'sign-up' ? { name: email.split('@')[0], email, password } : { email, password }
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!response.ok) { setError('KIRISH RAD ETILDI — maʼlumotlar noto‘g‘ri'); setBusy(false); return }
    router.push('/'); router.refresh()
  }

  return <form onSubmit={submit} className="auth-form">
    <label htmlFor="email">SHAXS / ELEKTRON POCHTA</label>
    <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="operator@node.local" />
    <label htmlFor="password">MAXFIY KOD</label>
    <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="hunter" />
    {error && <p className="error">{error}</p>}
    <button disabled={busy}>{busy ? (mode === 'sign-up' ? 'RO‘YXATDAN O‘TILMOQDA...' : 'AUTHENTICATING...') : (mode === 'sign-up' ? 'REGISTER OPERATOR' : 'SEANSNI BOSHLASH')}</button>
    <a className="auth-switch" href={mode === 'sign-up' ? '/sign-in' : '/sign-up'}>
      {mode === 'sign-up' ? 'ALREADY REGISTERED? SIGN IN' : 'YANGI OPERATORMISIZ? RO‘YXATDAN O‘TING'}
    </a>
  </form>
}
