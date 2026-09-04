import { AuthForm } from '@/components/auth-form'

export default function SignUpPage() {
  return <main className="login-shell"><section className="login-card"><div className="brand"><span className="brand-mark">◇</span><div><p>CYBERPUNK</p><h1>YADRO<span>_</span></h1></div></div><p className="eyebrow">YANGI OPERATOR HISOBINI YARATISH</p><AuthForm mode="sign-up" /><p className="login-foot">KIRISH SO‘ROVI QAYD ETILADI</p></section></main>
}
