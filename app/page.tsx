'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { PROFILES } from '@/lib/profiles'
import { themeVars } from '@/lib/theme'
import { startGuest } from '@/lib/session'
import { PRICES, LIMITS } from '@/lib/plans'
import { Showcase } from '@/components/landing/Showcase'

const FEATURES = [
  ['Strategy dashboard', 'Followers, net growth, reach, views, engagement, saves, shares, best days and top posts — per profile, per platform.'],
  ['Daily research', 'Fresh hooks, topics, scripts pulled from viral videos and story arcs — every idea names its source video.'],
  ['Goals calendar', 'A one-month grid with a goal and tasks for every day. Reset it for next month in one tap.'],
  ['Shooting requirements', 'Answer a few questions per profile and get shoot cards: where, when, what to prep, how to sort footage.'],
  ['Posting calendar', 'Slots from your weekly template, statuses from planned to posted, one-click “fill the month”.'],
  ['Scripts with status', 'A full writing editor. Draft → ready to shoot → shot, with categories per profile.'],
  ['Three checklists', 'Before writing, before posting (with an in-browser video analyser) and after posting (with a diagnosis).'],
  ['Moodboards', 'Pinterest boards and Cosmos clusters per profile, previewed right inside the system.'],
  ['Nothing shared', 'Each profile has its own data, colours and tools. Mix nothing, miss nothing.'],
]

export default function Landing() {
  const [sel, setSel] = useState(0)
  const [auto, setAuto] = useState(true)
  const vars = themeVars(PROFILES[sel]) as React.CSSProperties
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!auto) return
    timer.current = setInterval(() => setSel(s => (s + 1) % PROFILES.length), 3800)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [auto])

  function guest() { startGuest(); window.location.href = '/strategy' }
  const btn = 'inline-flex items-center justify-center px-5 py-3 text-[14px] font-bold rounded-[3px] transition-transform hover:-translate-y-0.5'

  return (
    <div style={{ ...vars, background: 'var(--bg)', backgroundImage: 'var(--grain)', color: 'var(--text)', transition: 'background-color .5s, color .5s', minHeight: '100vh' }}>
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center gap-3">
        <span className="text-[24px] font-bold tracking-tight" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Content OS</span>
        <span className="flex-1" />
        <button onClick={guest} className="text-[13px] font-bold px-3 py-2 underline underline-offset-4">Try as guest</button>
        <Link href="/login" className="text-[13px] font-bold px-4 py-2 rounded-[3px]" style={{ background: 'var(--text)', color: 'var(--bg)' }}>Log in</Link>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-10 pb-16">
        <p className="text-[11px] font-bold tracking-[.25em]" style={{ color: 'var(--primary)' }}>A STUDIO FOR EVERY ACCOUNT YOU RUN</p>
        <h1 className="mt-4 max-w-3xl" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(40px, 7vw, 76px)', lineHeight: 1.02, fontWeight: 700, letterSpacing: '-.02em' }}>
          Plan, shoot, post and learn — one profile at a time.
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
          Content OS gives every profile its own colours, calendar, research, scripts and analytics.
          Completely separate workspaces under one roof — built for creators who run more than one voice.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button onClick={guest} className={btn} style={{ background: 'var(--primary)', color: '#fff' }}>Try the guest demo</button>
          <Link href="/login" className={btn} style={{ border: '2px solid var(--text)' }}>Log in or sign up</Link>
        </div>
        <p className="mt-4 text-[12px]" style={{ color: 'var(--muted)' }}>From ${PRICES.standard}/month · bank deposit · non-refundable · see pricing below</p>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="mb-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(26px, 4vw, 40px)', lineHeight: 1.1 }}>Pick a profile. Watch the whole system re-dress itself.</h2>
          <p className="mt-2 text-[14px]" style={{ color: 'var(--text-2)' }}>Nine example profiles, each with its own palette and typeface. This page is wearing the one you choose.</p>
        </div>
        <Showcase selected={sel} onSelect={setSel} onInteract={() => setAuto(false)} />
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="mb-8" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(26px, 4vw, 40px)' }}>Everything a profile needs</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px" style={{ background: 'var(--border-strong)', border: '1px solid var(--border-strong)' }}>
          {FEATURES.map(([t, d], i) => (
            <div key={t} className="p-6" style={{ background: 'var(--bg)' }}>
              <span className="text-[11px] font-bold tracking-[.2em]" style={{ color: 'var(--primary)' }}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-2 text-[19px] font-bold" style={{ fontFamily: 'var(--font-display)' }}>{t}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-2)' }}>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="mb-8" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(26px, 4vw, 40px)' }}>How you get in</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[['1', 'Sign up & pay by bank deposit', 'Pick a plan, send the deposit, tell us the reference.'], ['2', 'Get your code by email', 'Once your deposit is confirmed, your personal login code arrives within 24 hours.'], ['3', 'Add your profiles', 'Log in with your email + code and create your own profiles — each one fully separate.']].map(([n, t, d]) => (
            <div key={n} className="flex gap-4">
              <span className="text-[44px] leading-none font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", color: 'var(--primary)' }}>{n}</span>
              <div><h3 className="font-bold text-[16px]">{t}</h3><p className="text-[13.5px] mt-1" style={{ color: 'var(--text-2)' }}>{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 py-20" style={{ background: 'var(--pf-dark)', color: 'var(--pf-light)' }}>
        <div className="max-w-6xl mx-auto">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(26px, 4vw, 40px)' }}>Simple pricing</h2>
          <p className="mt-2 text-[14px]" style={{ opacity: .7 }}>Monthly only — there is no yearly plan. Bank deposit only. Non-refundable.</p>
          <div className="grid md:grid-cols-3 gap-4 mt-8">
            {[
              { n: 'Guest', p: 'Free', s: 'sample-data demo', li: ['Strategy dashboard', 'Goals calendar', 'Daily research feed', 'First checklist', 'Nothing is saved'], cta: <button onClick={guest} className={btn} style={{ border: '2px solid var(--pf-light)' }}>Try the demo</button> },
              { n: 'Standard', p: `$${PRICES.standard}`, s: '/ month', li: [`Up to ${LIMITS.standard} profiles`, 'Every tool, saved to the cloud', 'Your own palette per profile', 'Separate data per profile'], cta: <Link href="/login?tab=signup" className={btn} style={{ background: 'var(--pf-a1)', color: '#111' }}>Sign up</Link>, hi: true },
              { n: 'Premium', p: `$${PRICES.premium}`, s: '/ month', li: [`Up to ${LIMITS.premium} profiles`, 'Everything in Standard', 'Built for multi-brand creators'], cta: <Link href="/login?tab=signup" className={btn} style={{ border: '2px solid var(--pf-light)' }}>Sign up</Link> },
            ].map(c => (
              <div key={c.n} className="p-6 flex flex-col" style={{ border: `2px solid ${c.hi ? 'var(--pf-a1)' : 'rgba(255,255,255,.2)'}` }}>
                <p className="text-[12px] font-bold tracking-[.2em]" style={{ opacity: .7 }}>{c.n.toUpperCase()}</p>
                <p className="mt-2 text-[44px] leading-none font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>{c.p}<span className="text-[14px] font-normal" style={{ opacity: .7 }}> {c.s}</span></p>
                <ul className="mt-5 space-y-1.5 text-[13.5px] flex-1">{c.li.map(x => <li key={x}>— {x}</li>)}</ul>
                <div className="mt-6">{c.cta}</div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[12px] max-w-3xl" style={{ opacity: .65 }}>
            Your fee covers the Content OS app and storage. Live platform data and AI research use third-party services (for example Claude, vidIQ and Meta&apos;s API)
            that can need their own paid plans — the full disclaimer is shown before you pay.
          </p>
        </div>
      </section>

      <footer className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap gap-4 text-[12px]" style={{ color: 'var(--muted)' }}>
        <span>© Content OS</span><span className="flex-1" />
        <button onClick={guest} className="underline underline-offset-2">Guest demo</button>
        <Link href="/login" className="underline underline-offset-2">Log in</Link>
        <Link href="/login?tab=signup" className="underline underline-offset-2">Sign up</Link>
      </footer>
    </div>
  )
}
