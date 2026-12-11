'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DEMO_PROFILE } from '@/lib/profiles'
import { themeVars } from '@/lib/theme'
import { useSession, loadSession, signOut } from '@/lib/session'
import { PLAN_LABEL, PRICES, LIMITS, type Plan } from '@/lib/plans'
import { PlanPicker, BankDetails, Disclaimer } from '@/components/auth/Payment'

const vars = themeVars(DEMO_PROFILE) as React.CSSProperties
const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

export default function AccountPage() {
  const router = useRouter()
  const s = useSession()
  const [plan, setPlan] = useState<Plan>('standard')
  const [bank, setBank] = useState('')
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [showTerms, setShowTerms] = useState(false)

  useEffect(() => { loadSession() }, [])
  useEffect(() => {
    if (!s.loaded) return
    if (s.role === 'none') router.replace('/login')
    else if (s.role === 'guest') router.replace('/demo')
    else if (s.role === 'owner') router.replace('/admin')
  }, [s.loaded, s.role, router])
  useEffect(() => { if (s.plan) setPlan(s.plan) }, [s.plan])

  if (!s.loaded || s.role !== 'user') return <div className="min-h-screen" style={{ ...vars, background: 'var(--bg)' }} />

  const expired = !s.active
  const pending = s.payments.some(p => p.status === 'submitted')
  const label = 'text-[11px] font-bold uppercase tracking-wider mb-1.5 block'

  async function pay(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true)
    try {
      const r = await fetch('/api/account/payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, bank, ref }) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not send.'); setBusy(false); return }
      setMsg('Thanks — your payment note is with us. We confirm it manually, usually within 24 hours.'); setRef(''); await loadSession()
    } catch { setErr('Network error.') }
    setBusy(false)
  }

  return (
    <div className="min-h-screen" style={{ ...vars, background: 'var(--bg)', backgroundImage: 'var(--grain)', color: 'var(--text)' }}>
      <header className="max-w-3xl mx-auto px-6 pt-8 flex items-center justify-between">
        <Link href="/" className="text-[22px] font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Content OS</Link>
        <div className="flex items-center gap-4 text-[12px] font-semibold">
          {!expired && <Link href="/profiles" className="underline underline-offset-2">Your profiles</Link>}
          <button onClick={signOut} className="underline underline-offset-2">Sign out</button>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, lineHeight: 1.1 }}>Your account</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>{s.name} · {s.email}</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {[
            ['Plan', s.plan ? `${PLAN_LABEL[s.plan]} · $${PRICES[s.plan]}/mo` : '—'],
            [expired ? 'Status' : 'Active until', expired ? (s.status === 'suspended' ? 'Suspended' : s.paidUntil ? `Expired ${fmt(s.paidUntil)}` : 'Awaiting payment confirmation') : fmt(s.paidUntil)],
            ['Profiles', `${s.profiles.length} of ${s.limit}`],
          ].map(([k, v]) => (
            <div key={k} className="p-4 rounded-md" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderLeft: '4px solid var(--primary)' }}>
              <p className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>{k}</p>
              <p className="font-bold mt-1" style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{v}</p>
            </div>
          ))}
        </div>

        {expired && (
          <div className="p-4 rounded-md text-sm" style={{ background: 'var(--primary-soft)', border: '1px solid var(--primary)' }}>
            {s.status === 'suspended' ? 'This account is suspended.' : s.paidUntil
              ? 'Your subscription has ended, so the workspace is paused. Your data is kept — pay for a new month below and it comes straight back.'
              : 'Your payment has not been confirmed yet. Once it is, your workspace unlocks here automatically.'}
          </div>
        )}

        <section className="space-y-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>{s.paidUntil ? 'Renew or upgrade' : 'Send a payment'}</h2>
          <PlanPicker value={plan} onChange={setPlan} />
          <BankDetails plan={plan} />
          <form onSubmit={pay} className="grid sm:grid-cols-2 gap-4 items-end">
            <div><label className={label} style={{ color: 'var(--muted)' }}>Bank you paid into</label>
              <select className="cs-input" value={bank} onChange={e => setBank(e.target.value)}><option value="">Choose…</option><option value="alfalah">Bank Alfalah (PKR)</option><option value="clearbank">Clear Bank (GBP)</option></select></div>
            <div><label className={label} style={{ color: 'var(--muted)' }}>Payment reference</label><input className="cs-input" value={ref} onChange={e => setRef(e.target.value)} placeholder="Transaction ID, or sender name + date" /></div>
            <button className="cs-btn sm:col-span-2 py-2.5" disabled={busy || !bank || ref.trim().length < 3}>{busy ? 'Sending…' : `I have paid US$${PRICES[plan]}`}</button>
          </form>
          {msg && <p className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>{msg}</p>}
          {err && <p className="text-sm font-semibold" style={{ color: '#B3202E' }}>{err}</p>}
          <p className="text-[12px]" style={{ color: 'var(--muted)' }}>Monthly only · bank deposit only · non-refundable. Premium allows up to {LIMITS.premium} profiles; Standard {LIMITS.standard}.</p>
        </section>

        {s.payments.length > 0 && (
          <section>
            <h2 className="mb-3" style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>Payment notes</h2>
            <div className="rounded-md overflow-hidden" style={{ border: '1px solid var(--border)', background: 'var(--card)' }}>
              {s.payments.map(p => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]" style={{ borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--muted)', width: 96 }}>{fmt(p.at)}</span>
                  <span className="flex-1">{PLAN_LABEL[p.plan]} · {p.bank === 'alfalah' ? 'Alfalah' : 'Clear Bank'} · <span style={{ color: 'var(--text-2)' }}>{p.ref}</span></span>
                  <span className="chip" style={{ textTransform: 'capitalize' }}>{p.status === 'submitted' ? 'awaiting confirmation' : p.status}</span>
                </div>
              ))}
            </div>
            {pending && <p className="text-[12px] mt-2" style={{ color: 'var(--muted)' }}>Waiting for confirmation — normally within 24 hours.</p>}
          </section>
        )}

        <div>
          <button className="text-[12px] underline underline-offset-2" style={{ color: 'var(--text-2)' }} onClick={() => setShowTerms(v => !v)}>{showTerms ? 'Hide' : 'Show'} terms &amp; disclaimer</button>
          {showTerms && <div className="mt-3"><Disclaimer /></div>}
        </div>
      </main>
    </div>
  )
}
