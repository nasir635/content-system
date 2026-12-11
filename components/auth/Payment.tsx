'use client'
import { useState } from 'react'
import { BANKS, PRICES, LIMITS, PLAN_LABEL, type Plan } from '@/lib/plans'

export function PlanPicker({ value, onChange }: { value: Plan; onChange: (p: Plan) => void }) {
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {(['standard', 'premium'] as Plan[]).map(p => {
        const on = value === p
        return (
          <button type="button" key={p} onClick={() => onChange(p)} className="text-left p-4 rounded-md transition-colors"
            style={{ border: `2px solid ${on ? 'var(--primary)' : 'var(--border)'}`, background: on ? 'var(--primary-soft)' : 'var(--card)' }}>
            <div className="flex items-baseline justify-between">
              <span className="font-bold" style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{PLAN_LABEL[p]}</span>
              <span className="text-xl font-extrabold">${PRICES[p]}<span className="text-xs font-medium" style={{ color: 'var(--muted)' }}> / month</span></span>
            </div>
            <p className="text-[13px] mt-1.5" style={{ color: 'var(--text-2)' }}>
              {p === 'standard' ? `Up to ${LIMITS.standard} profiles, every tool.` : `Up to ${LIMITS.premium} profiles, every tool.`}
            </p>
          </button>
        )
      })}
    </div>
  )
}

function CopyRow({ k, v }: { k: string; v: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 py-1.5" style={{ borderBottom: '1px dashed var(--border)' }}>
      <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>{k}</span>
      <button type="button" className="text-[13px] font-semibold text-right break-all"
        onClick={() => { navigator.clipboard?.writeText(v); setDone(true); setTimeout(() => setDone(false), 1200) }}
        title="Click to copy">{done ? 'Copied ✓' : v}</button>
    </div>
  )
}

export function BankDetails({ plan }: { plan: Plan }) {
  return (
    <div>
      <p className="text-[13px] mb-3" style={{ color: 'var(--text-2)' }}>
        Send <b>US${PRICES[plan]}</b> (or the equivalent in PKR / GBP at that day&apos;s rate) by bank deposit to <b>either</b> account below.
        Any bank fees or conversion costs are yours — the amount received must be at least US${PRICES[plan]}. Click any value to copy it.
      </p>
      <div className="grid md:grid-cols-2 gap-3">
        {BANKS.map(b => (
          <div key={b.id} className="p-4 rounded-md" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <p className="font-bold" style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>{b.title}</p>
            <p className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>{b.region}</p>
            {b.rows.map(([k, v]) => <CopyRow key={k} k={k} v={v} />)}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Disclaimer() {
  const li = 'text-[13px] leading-relaxed'
  return (
    <div className="rounded-md p-5" style={{ background: 'var(--card)', border: '2px solid var(--text)' }}>
      <p className="text-[11px] font-bold tracking-[.2em]" style={{ color: 'var(--primary)' }}>READ THIS BEFORE YOU PAY</p>
      <h3 className="mt-1" style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>What your subscription covers — and what it doesn&apos;t</h3>

      <p className="text-[12px] font-bold mt-4 mb-1">Included in the $2 / $5 monthly fee</p>
      <ul className={`${li} list-disc pl-5 space-y-1`}>
        <li>Access to the Content OS web app and private cloud storage for the profiles you create.</li>
        <li>Every in-app tool: strategy dashboard, goals &amp; posting calendars, shooting requirements, scripts, the three checklists, the in-browser video analyser, moodboard, and manual metric logging.</li>
      </ul>

      <p className="text-[12px] font-bold mt-4 mb-1">NOT included — third-party services that may need their own paid plans</p>
      <ul className={`${li} list-disc pl-5 space-y-1`}>
        <li><b>Daily AI research</b> (hooks, topics, scripts from viral videos): runs from an AI agent you schedule yourself. It needs <b>your own Claude account on a paid plan</b> that supports scheduled tasks, plus a <b>vidIQ</b> connection (vidIQ&apos;s own paid plan / credits apply). Without them you can still add research ideas by hand.</li>
        <li><b>Instagram &amp; Facebook auto-sync:</b> needs a Meta Business/Creator account linked to a Facebook Page and a Meta developer access token. Meta&apos;s API is free but technical, and a token is <u>not</u> set up automatically for member accounts. Until one is connected you log your numbers manually.</li>
        <li><b>TikTok &amp; Pinterest stats:</b> there is no direct connection — numbers come from manual snapshots or from your own research agent.</li>
        <li><b>Moodboard:</b> needs your own free Pinterest / Cosmos accounts; only public boards can be previewed.</li>
        <li>An email address you can receive mail on — your login code is sent there.</li>
      </ul>

      <p className="text-[12px] font-bold mt-4 mb-1">Payment terms</p>
      <ul className={`${li} list-disc pl-5 space-y-1`}>
        <li><b>Bank deposit only.</b> No cards, wallets or other methods. <b>Monthly only</b> — there is no yearly plan.</li>
        <li><b>Non-refundable.</b> Once you pay, the amount is not returned, including if you stop using the system mid-month.</li>
        <li>Your plan switches on only after the deposit is <b>manually confirmed</b>. Your personal <b>login code is emailed to you within 24 hours</b> of that confirmation.</li>
        <li><b>Standard ($2/month)</b> allows up to {LIMITS.standard} profiles. <b>Premium ($5/month)</b> allows up to {LIMITS.premium}.</li>
        <li>Each code belongs to one person — do not share it. If a month isn&apos;t renewed your access pauses; your saved data is kept for when you renew.</li>
      </ul>
    </div>
  )
}
