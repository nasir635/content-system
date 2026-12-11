'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DEMO_PROFILE } from '@/lib/profiles'
import { themeVars } from '@/lib/theme'
import { useSession, loadSession, signOut } from '@/lib/session'
import { PLAN_LABEL, PRICES, type Plan } from '@/lib/plans'

const vars = themeVars(DEMO_PROFILE) as React.CSSProperties
const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'
const BANK = (b: string) => (b === 'alfalah' ? 'Bank Alfalah' : b === 'clearbank' ? 'Clear Bank' : b)

interface Acct {
  id: string; email: string; name: string; status: 'pending' | 'active' | 'suspended'; plan: Plan; requestedPlan: Plan; paidUntil?: string
  hasCode: boolean; active: boolean; createdAt: string; lastLoginAt?: string; profiles: unknown[]; limit: number
  payments: { id: string; at: string; plan: Plan; bank: string; ref: string; status: 'submitted' | 'confirmed' | 'rejected' }[]
}
interface Issued { email: string; name: string; code: string; plan: Plan; until?: string }

export default function Admin() {
  const router = useRouter()
  const sess = useSession()
  const [accts, setAccts] = useState<Acct[]>([])
  const [filter, setFilter] = useState<'action' | 'active' | 'all'>('action')
  const [issued, setIssued] = useState<Issued | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [months, setMonths] = useState<Record<string, number>>({})
  const [planPick, setPlanPick] = useState<Record<string, Plan>>({})

  useEffect(() => { loadSession() }, [])
  useEffect(() => { if (sess.loaded && sess.role !== 'owner') router.replace(sess.role === 'user' ? '/profiles' : '/login') }, [sess.loaded, sess.role, router])

  const refresh = useCallback(async () => {
    const r = await fetch('/api/admin/accounts', { cache: 'no-store' })
    const d = await r.json()
    if (d.error) setErr(d.error); else { setErr(''); setAccts(d.accounts) }
  }, [])
  useEffect(() => { if (sess.role === 'owner') refresh() }, [sess.role, refresh])

  async function act(a: Acct, action: string, extra: Record<string, unknown> = {}) {
    if (action === 'delete' && !confirm(`Delete ${a.email} permanently? This cannot be undone.`)) return
    setBusy(a.id + action)
    const r = await fetch('/api/admin/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: a.id, action, ...extra }) })
    const d = await r.json()
    setBusy('')
    if (!d.ok) { setErr(d.error || 'Failed'); return }
    if (d.code) setIssued({ email: a.email, name: a.name, code: d.code, plan: d.account.plan, until: d.account.paidUntil })
    refresh()
  }

  const needs = (a: Acct) => a.payments.some(p => p.status === 'submitted')
  const shown = accts.filter(a => filter === 'all' || (filter === 'action' ? needs(a) : a.active))
  const counts = { action: accts.filter(needs).length, active: accts.filter(a => a.active).length, all: accts.length }

  function mailto(i: Issued) {
    const body = `Hi ${i.name.split(' ')[0] || ''},\n\nThanks — your payment is confirmed. Your Content OS login code:\n\n    ${i.code}\n\nLog in at ${location.origin}/login with this email address and the code.\nPlan: ${PLAN_LABEL[i.plan]}${i.until ? ` · active until ${fmt(i.until)}` : ''}\n\nKeep the code private — it is for you only.\n\nNasir`
    return `mailto:${i.email}?subject=${encodeURIComponent('Your Content OS login code')}&body=${encodeURIComponent(body)}`
  }

  if (sess.role !== 'owner') return <div className="min-h-screen" style={{ ...vars, background: 'var(--bg)' }} />

  return (
    <div className="min-h-screen" style={{ ...vars, background: 'var(--bg)', backgroundImage: 'var(--grain)', color: 'var(--text)' }}>
      <header className="max-w-5xl mx-auto px-6 pt-8 flex items-center justify-between">
        <span className="text-[22px] font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Content OS · Admin</span>
        <div className="flex items-center gap-4 text-[12px] font-semibold">
          <Link href="/admin/design" className="cs-btn" style={{ minHeight: 36, padding: '0 16px' }}>Design Studio</Link>
          <Link href="/profiles" className="underline underline-offset-2">My profiles</Link>
          <button onClick={signOut} className="underline underline-offset-2">Sign out</button>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 34 }}>Members &amp; payments</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Check the deposit in your bank, press <b>Confirm payment</b>, then email the member the code that appears. Codes are shown once — if lost, generate a new one.</p>
        </div>
        {err && <p className="text-sm font-semibold" style={{ color: '#B3202E' }}>{err}</p>}

        {issued && (
          <div className="p-5 rounded-md" style={{ background: 'var(--pf-dark)', color: 'var(--pf-light)' }}>
            <p className="text-[13px] font-medium" style={{ color: 'var(--text-2)' }}>Login code for {issued.email}</p>
            <p className="mt-2 text-3xl font-bold" style={{ fontFamily: 'ui-monospace, monospace', letterSpacing: '.12em' }}>{issued.code}</p>
            <div className="flex flex-wrap gap-3 mt-4">
              <a className="cs-btn" href={mailto(issued)}>Open email draft</a>
              <button className="cs-btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => navigator.clipboard?.writeText(issued.code)}>Copy code</button>
              <button className="text-xs underline" onClick={() => setIssued(null)}>Dismiss</button>
            </div>
            <p className="text-[11px] mt-3" style={{ opacity: .6 }}>This code is not stored anywhere in readable form. Send it before leaving this page.</p>
          </div>
        )}

        <div className="flex gap-2">
          {(['action', 'active', 'all'] as const).map(f => (
            <button key={f} className="pf-pill" data-on={filter === f} onClick={() => setFilter(f)}>
              {f === 'action' ? 'Needs action' : f === 'active' ? 'Active' : 'Everyone'} · {counts[f]}
            </button>
          ))}
          <button className="pf-pill ml-auto" onClick={refresh}>↻ Refresh</button>
        </div>

        {shown.length === 0 && <p className="text-sm py-8 text-center" style={{ color: 'var(--muted)' }}>Nothing here.</p>}
        <div className="space-y-4">
          {shown.map(a => {
            const last = [...a.payments].reverse().find(p => p.status === 'submitted')
            const pickPlan = planPick[a.id] ?? last?.plan ?? a.requestedPlan
            return (
              <div key={a.id} className="p-5 rounded-md" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <b style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{a.name}</b>
                  <span className="text-[13px]" style={{ color: 'var(--text-2)' }}>{a.email}</span>
                  <span className="chip">{a.status}</span>
                  <span className="chip">{PLAN_LABEL[a.plan]}</span>
                  <span className="text-[12px] ml-auto" style={{ color: 'var(--muted)' }}>{a.profiles.length}/{a.limit} profiles · until {fmt(a.paidUntil)} · joined {fmt(a.createdAt)}{a.lastLoginAt ? ` · last login ${fmt(a.lastLoginAt)}` : ''}</span>
                </div>

                {a.payments.length > 0 && (
                  <div className="mt-3 text-[13px] space-y-1">
                    {[...a.payments].reverse().slice(0, 4).map(p => (
                      <div key={p.id} className="flex gap-3" style={{ color: p.status === 'submitted' ? 'var(--text)' : 'var(--muted)' }}>
                        <span style={{ width: 92 }}>{fmt(p.at)}</span>
                        <span>{PLAN_LABEL[p.plan]} (${PRICES[p.plan]}) · {BANK(p.bank)} · ref “{p.ref}”</span>
                        <span className="chip ml-auto">{p.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 mt-4">
                  {needs(a) && <>
                    <select className="cs-input" style={{ width: 'auto' }} value={pickPlan} onChange={e => setPlanPick({ ...planPick, [a.id]: e.target.value as Plan })}>
                      <option value="standard">Standard $2</option><option value="premium">Premium $5</option>
                    </select>
                    <select className="cs-input" style={{ width: 'auto' }} value={months[a.id] ?? 1} onChange={e => setMonths({ ...months, [a.id]: Number(e.target.value) })}>
                      {[1, 2, 3, 6, 12].map(m => <option key={m} value={m}>{m} month{m > 1 ? 's' : ''}</option>)}
                    </select>
                    <button className="cs-btn" disabled={!!busy} onClick={() => act(a, 'confirm', { plan: pickPlan, months: months[a.id] ?? 1 })}>
                      {busy === a.id + 'confirm' ? '…' : a.hasCode ? 'Confirm payment & extend' : 'Confirm payment & create code'}
                    </button>
                    <button className="cs-btn-outline" disabled={!!busy} onClick={() => act(a, 'reject')}>Reject</button>
                  </>}
                  {a.hasCode && <button className="cs-btn-outline" disabled={!!busy} onClick={() => act(a, 'code')}>New code</button>}
                  {a.status === 'suspended'
                    ? <button className="cs-btn-outline" onClick={() => act(a, 'reinstate')}>Reinstate</button>
                    : <button className="cs-btn-outline" onClick={() => act(a, 'suspend')}>Suspend</button>}
                  {!needs(a) && <select className="cs-input" style={{ width: 'auto' }} value={a.plan} onChange={e => act(a, 'setplan', { plan: e.target.value })}>
                    <option value="standard">Plan: Standard</option><option value="premium">Plan: Premium</option></select>}
                  <button className="text-[12px] underline ml-auto" style={{ color: '#B3202E' }} onClick={() => act(a, 'delete')}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
