'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DEMO_PROFILE } from '@/lib/profiles'
import { themeVars } from '@/lib/theme'
import { type Plan, PRICES } from '@/lib/plans'
import { PlanPicker, BankDetails, Disclaimer } from '@/components/auth/Payment'

type Tab = 'login' | 'signup'
const vars = themeVars(DEMO_PROFILE) as React.CSSProperties

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-[11px] font-bold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--muted)' }}>{children}</label>
}

function MemberLogin({ onOwner, from }: { onOwner: () => void; from: string | null }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const r = await fetch('/api/account/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code }) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not log in.'); setBusy(false); return }
      window.location.href = from || '/profiles'
    } catch { setErr('Network error. Try again.'); setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div><Label>Email</Label><input className="cs-input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoFocus /></div>
      <div><Label>Access code</Label>
        <input className="cs-input" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX" spellCheck={false} autoComplete="off"
          style={{ fontFamily: 'ui-monospace, monospace', letterSpacing: '.12em' }} />
      </div>
      {err && <p className="text-xs font-semibold" style={{ color: '#B3202E' }}>{err}</p>}
      <button className="cs-btn w-full py-2.5" disabled={busy || !email || !code}>{busy ? 'Checking…' : 'Log in'}</button>
      <p className="text-[12px]" style={{ color: 'var(--muted)' }}>
        No code yet? Your code is emailed to you within 24 hours after your bank deposit is confirmed. Haven&apos;t paid? Use the <b>Sign up</b> tab.
      </p>
      <button type="button" onClick={onOwner} className="text-[11px] underline underline-offset-2" style={{ color: 'var(--faint)' }}>Owner login</button>
    </form>
  )
}

function OwnerLogin({ onBack, from }: { onBack: () => void; from: string | null }) {
  const [mode, setMode] = useState<'loading' | 'setup' | 'login'>('loading')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/auth').then(r => r.json()).then(d => setMode(d.configured ? 'login' : 'setup')).catch(() => setMode('login'))
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    if (mode === 'setup') {
      if (password.length < 6) { setErr('Password must be at least 6 characters.'); return }
      if (password !== confirm) { setErr('Passwords do not match.'); return }
    }
    setBusy(true)
    try {
      const res = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: mode === 'setup' ? 'setup' : 'login', password }) })
      const d = await res.json()
      if (!res.ok || !d.ok) { setErr(d.error || 'Something went wrong.'); setBusy(false); return }
      window.location.href = from || '/profiles'
    } catch { setErr('Network error. Try again.'); setBusy(false) }
  }

  if (mode === 'loading') return <p className="text-sm py-6 text-center" style={{ color: 'var(--muted)' }}>Loading…</p>
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-[13px]" style={{ color: 'var(--text-2)' }}>{mode === 'setup' ? 'Create the owner password to protect the portal.' : 'Owner password'}</p>
      <div><Label>{mode === 'setup' ? 'New password' : 'Password'}</Label><input type="password" className="cs-input" value={password} onChange={e => setPassword(e.target.value)} autoFocus /></div>
      {mode === 'setup' && <div><Label>Confirm password</Label><input type="password" className="cs-input" value={confirm} onChange={e => setConfirm(e.target.value)} /></div>}
      {err && <p className="text-xs font-semibold" style={{ color: '#B3202E' }}>{err}</p>}
      <button className="cs-btn w-full py-2.5" disabled={busy || !password}>{busy ? 'Please wait…' : mode === 'setup' ? 'Set password & enter' : 'Unlock'}</button>
      <button type="button" onClick={onBack} className="text-[11px] underline underline-offset-2" style={{ color: 'var(--faint)' }}>← Back to member login</button>
    </form>
  )
}

function Signup() {
  const [plan, setPlan] = useState<Plan>('standard')
  const [accepted, setAccepted] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [bank, setBank] = useState('')
  const [ref, setRef] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const r = await fetch('/api/account/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, plan, bank, ref, accepted }) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not send your request.'); setBusy(false); return }
      setDone(true)
    } catch { setErr('Network error. Try again.'); setBusy(false) }
  }

  if (done) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center text-xl text-white" style={{ background: 'var(--primary)' }}>✓</div>
        <h3 className="mt-4" style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>Request received</h3>
        <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: 'var(--text-2)' }}>
          Once your deposit is confirmed, your personal login code will be emailed to <b>{email}</b> within 24 hours. Check spam if you don&apos;t see it.
        </p>
      </div>
    )
  }

  const step = (n: number, t: string) => <h3 className="flex items-center gap-2.5 mb-3" style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
    <span className="w-6 h-6 rounded-full text-[12px] font-bold flex items-center justify-center text-white" style={{ background: 'var(--primary)', fontFamily: 'var(--font-inter), sans-serif' }}>{n}</span>{t}</h3>

  return (
    <form onSubmit={submit} className="space-y-8">
      <section>{step(1, 'Pick a plan')}<PlanPicker value={plan} onChange={setPlan} />
        <p className="text-[12px] mt-2" style={{ color: 'var(--muted)' }}>Monthly only · bank deposit only · non-refundable. Need more profiles later? Upgrade to Premium any time.</p></section>
      <section>{step(2, 'Read the disclaimer')}<Disclaimer />
        <label className="flex items-start gap-2.5 mt-3 text-[13px] cursor-pointer">
          <input type="checkbox" className="mt-1" checked={accepted} onChange={e => setAccepted(e.target.checked)} />
          <span>I have read the above, I understand the fee is <b>non-refundable</b>, and I accept that live platform data and AI research depend on third-party plans I may have to pay for separately.</span>
        </label></section>
      <section>{step(3, `Send US$${PRICES[plan]} by bank deposit`)}<BankDetails plan={plan} /></section>
      <section>{step(4, 'Tell us you paid')}
        <div className="grid sm:grid-cols-2 gap-4">
          <div><Label>Your name</Label><input className="cs-input" value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></div>
          <div><Label>Email for your login code</Label><input className="cs-input" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></div>
          <div><Label>Bank you paid into</Label>
            <select className="cs-input" value={bank} onChange={e => setBank(e.target.value)}>
              <option value="">Choose…</option><option value="alfalah">Bank Alfalah (PKR)</option><option value="clearbank">Clear Bank (GBP)</option>
            </select></div>
          <div><Label>Payment reference</Label><input className="cs-input" value={ref} onChange={e => setRef(e.target.value)} placeholder="Transaction ID, or sender name + date" /></div>
        </div>
        {err && <p className="text-xs font-semibold mt-3" style={{ color: '#B3202E' }}>{err}</p>}
        <button className="cs-btn w-full py-3 mt-4" disabled={busy || !accepted}>{busy ? 'Sending…' : 'I have paid — send my request'}</button>
        {!accepted && <p className="text-[11px] mt-1.5" style={{ color: 'var(--muted)' }}>Tick the box above to continue.</p>}
      </section>
    </form>
  )
}

export default function LoginPage() {
  const [tab, setTab] = useState<Tab>('login')
  const [owner, setOwner] = useState(false)
  const [from, setFrom] = useState<string | null>(null)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('tab') === 'signup') setTab('signup')
    setFrom(q.get('from'))
  }, [])

  return (
    <div className="min-h-screen" style={{ ...vars, background: 'var(--bg)', backgroundImage: 'var(--grain)', color: 'var(--text)' }}>
      <header className="max-w-3xl mx-auto px-6 pt-8 flex items-center justify-between">
        <Link href="/" className="text-[22px] font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Content OS</Link>
        <Link href="/" className="text-[12px] font-semibold underline underline-offset-2" style={{ color: 'var(--text-2)' }}>← Back to home</Link>
      </header>
      <main className={`mx-auto px-6 py-10 ${tab === 'signup' ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="inline-flex p-1 rounded-md mb-6" style={{ background: 'var(--bg-soft2)' }}>
          {(['login', 'signup'] as Tab[]).map(t => (
            <button key={t} onClick={() => { setTab(t); setOwner(false) }} className="px-5 py-2 rounded text-sm font-bold"
              style={{ background: tab === t ? 'var(--card)' : 'transparent', color: tab === t ? 'var(--text)' : 'var(--muted)', boxShadow: tab === t ? '0 1px 0 var(--border-strong)' : 'none' }}>
              {t === 'login' ? 'Log in' : 'Sign up'}
            </button>
          ))}
        </div>
        <h1 className="mb-1" style={{ fontFamily: 'var(--font-display)', fontSize: 34, lineHeight: 1.1 }}>
          {tab === 'login' ? (owner ? 'Owner login' : 'Welcome back') : 'Get your own Content OS'}
        </h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>
          {tab === 'login' ? 'Use the email you signed up with and the access code we emailed you.' : 'Pay by bank deposit, then receive a personal access code by email.'}
        </p>
        <div className="p-6 rounded-md" style={{ background: tab === 'login' ? 'var(--card)' : 'transparent', border: tab === 'login' ? '1px solid var(--border)' : 'none', padding: tab === 'login' ? undefined : 0 }}>
          {tab === 'signup' ? <Signup /> : owner ? <OwnerLogin onBack={() => setOwner(false)} from={from} /> : <MemberLogin onOwner={() => setOwner(true)} from={from} />}
        </div>
      </main>
    </div>
  )
}
