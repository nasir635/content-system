'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { PROFILES } from '@/lib/profiles'
import { contrast } from '@/lib/theme'
import { startGuest } from '@/lib/session'
import { PRICES, LIMITS } from '@/lib/plans'
import { Showcase } from '@/components/landing/Showcase'
import './landing.css'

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

const STEPS = [
  ['1', 'Sign up and pay by bank deposit', 'Pick a plan, send the deposit, tell us the reference.'],
  ['2', 'Get your code by email', 'Once your deposit is confirmed, your personal login code arrives within 24 hours.'],
  ['3', 'Add your profiles', 'Log in with your email and code, then create your own profiles — each one fully separate.'],
]

const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>

function CtaLink({ href, onClick, children, tone = '', small = false }: { href?: string; onClick?: () => void; children: React.ReactNode; tone?: string; small?: boolean }) {
  const cls = `lp-btn ${tone} ${small ? 'sm' : ''}`
  return (
    <span className="lp-cta">
      {href ? <Link href={href} className={cls}>{children}</Link> : <button type="button" onClick={onClick} className={cls}>{children}</button>}
      <span className="lp-arrow" aria-hidden="true"><Arrow /></span>
    </span>
  )
}

// profile accent that stays visible on the sand backdrop
const orbColour = (i: number) => {
  const c = PROFILES[i].palette
  return [c.dominant, c.accent1, c.accent2, c.dark].find(x => contrast(x, '#F2E6D6') > 1.5) ?? c.dark
}

export default function Landing() {
  const [sel, setSel] = useState(0)
  const [auto, setAuto] = useState(true)
  const [today, setToday] = useState<{ wd: string; d: string } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const n = new Date()
    setToday({ wd: n.toLocaleDateString('en-US', { weekday: 'short' }), d: String(n.getDate()) })
  }, [])

  useEffect(() => {
    if (!auto) return
    timer.current = setInterval(() => setSel(s => (s + 1) % PROFILES.length), 4200)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [auto])

  // scroll reveal + cursor parallax on the backdrop
  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.classList.add('js')
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.12 })
    el.querySelectorAll('.rv').forEach(n => io.observe(n))
    let raf = 0
    const move = (e: PointerEvent) => {
      if (reduce || e.pointerType !== 'mouse') return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', String((e.clientX / window.innerWidth - 0.5).toFixed(3)))
        el.style.setProperty('--py', String((e.clientY / window.innerHeight - 0.5).toFixed(3)))
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { io.disconnect(); window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])

  function tilt(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const t = e.currentTarget, r = t.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    t.style.transform = `perspective(900px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg) translateY(-6px)`
  }
  function untilt(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.transform = '' }
  const tp = { onPointerMove: tilt, onPointerLeave: untilt }

  function guest() { startGuest(); window.location.href = '/strategy' }

  return (
    <div ref={root} className="lp">
      <div className="lp-bg" aria-hidden="true">
        <span className="lp-orb o1" /><span className="lp-orb o2" /><span className="lp-orb o3" /><span className="lp-orb o4" />
      </div>

      <header className="lp-nav lp-glass" style={{ borderRadius: 999 }}>
        <span className="lp-logo">Content OS</span>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={guest} className="lp-link lp-hide-sm">Guest demo</button>
        <Link href="/login?tab=signup" className="lp-link">Sign up</Link>
        <CtaLink href="/login" small>Log in</CtaLink>
      </header>

      <div className="lp-wrap">
        <section className="lp-hero">
          <div>
            <p className="lp-credit">A studio for every account you run</p>
            <h1 className="lp-h1 lp-display">
              Plan, shoot, post
              <span className="lp-serif">one profile at a time.</span>
            </h1>
            <p className="lp-lede">
              Content OS gives every profile its own colours, calendar, research, scripts and analytics.
              Completely separate workspaces under one roof, built for creators who run more than one voice.
            </p>
            <div className="lp-hero-cta">
              <CtaLink onClick={guest}>Try the guest demo</CtaLink>
              <Link href="/login" className="lp-btn ghost">Log in or sign up</Link>
            </div>
            <p className="lp-credit" style={{ marginTop: 22 }}>From ${PRICES.standard} / month · bank deposit · non-refundable</p>
          </div>

          <div className="lp-stage" aria-label="Preview of the system with sample data">
            <span className="lp-sphere sp1" aria-hidden="true" />
            <span className="lp-sphere sp2" aria-hidden="true" />
            <div className="lp-glass lp-tilt lp-card-login" {...tp}>
              <p className="lp-credit">Welcome back</p>
              <p className="lp-display" style={{ fontSize: 44, marginTop: 8 }}>Log in</p>
              <p style={{ fontSize: 14, color: 'var(--ink-2)', marginTop: 8, lineHeight: 1.5 }}>Use your email and the code we sent you.</p>
              <div style={{ marginTop: 18 }}><CtaLink href="/login" small>Continue</CtaLink></div>
            </div>
            <div className="lp-glass lp-tilt lp-card-date" {...tp}>
              <div className="lp-date-side">
                <b>{today ? <>{today.wd}<br />{today.d}</> : <>Today</>}</b>
                <i aria-hidden="true" />
              </div>
              <div className="lp-date-main">
                <div><p className="lp-credit">Posting calendar</p><p style={{ marginTop: 8, lineHeight: 1.5 }}>3 slots today<br />Reel · Story · Carousel</p></div>
                <p style={{ fontSize: 12, color: 'var(--ink-2)' }}>Sample data</p>
              </div>
            </div>
            <div className="lp-dark lp-tilt lp-card-dark" {...tp}>
              <div><p className="lp-credit" style={{ color: 'var(--gold)' }}>New in</p><p className="lp-display" style={{ fontSize: 34, marginTop: 6 }}>Daily research</p></div>
              <button type="button" onClick={guest} style={{ textAlign: 'right', fontSize: 14, fontWeight: 600, color: 'var(--sand)', marginTop: 16 }}>Discover →</button>
            </div>
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-credit">Nine example profiles</p>
            <h2 className="lp-h2 lp-display">Pick a profile<span className="lp-serif"> and watch the system re-dress itself.</span></h2>
            <p className="lp-sub">Each profile has its own palette and typeface. The demo below shows the one you choose.</p>
          </div>
          <div className="lp-profiles">
            {PROFILES.map((q, i) => (
              <button key={q.id} type="button" aria-pressed={i === sel} onClick={() => { setAuto(false); setSel(i) }}
                className="lp-glass lp-tilt lp-prof rv" style={{ ['--d' as string]: `${(i % 3) * 80}ms` }} {...tp}>
                <span className="orb" style={{ background: `radial-gradient(circle at 35% 30%, #fff 0, ${orbColour(i)} 62%)` }} aria-hidden="true" />
                <span className="no">{String(i + 1).padStart(2, '0')}</span>
                <h3>{q.name}</h3>
                <p>{q.tagline}</p>
              </button>
            ))}
          </div>
          <div className="lp-demo rv">
            <Showcase selected={sel} onSelect={setSel} onInteract={() => setAuto(false)} hideSelector />
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-credit">What's inside</p>
            <h2 className="lp-h2 lp-display">Everything a profile needs</h2>
          </div>
          <div className="lp-bento">
            {FEATURES.map(([t, d], i) => (
              <div key={t} className={`${i === 0 ? 'lp-dark big' : 'lp-glass'} lp-fcard lp-tilt rv`} style={{ ['--d' as string]: `${(i % 4) * 70}ms` }} {...tp}>
                <div>
                  <span className="lp-fno">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{t}</h3>
                </div>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-credit">Three steps</p>
            <h2 className="lp-h2 lp-display">How you get in</h2>
          </div>
          <div className="lp-steps">
            {STEPS.map(([n, t, d], i) => (
              <div key={n} className="lp-glass lp-step lp-tilt rv" style={{ ['--d' as string]: `${i * 90}ms` }} {...tp}>
                <span className="n" aria-hidden="true">{n}</span>
                <div><h3>{t}</h3><p>{d}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-credit">Monthly only · bank deposit · non-refundable</p>
            <h2 className="lp-h2 lp-display">Simple pricing</h2>
            <p className="lp-sub">There is no yearly plan.</p>
          </div>
          <div className="lp-prices">
            <div className="lp-glass lp-price lp-tilt rv" {...tp}>
              <p className="nm">Guest</p>
              <p className="pr">Free<small>sample-data demo</small></p>
              <ul>{['Strategy dashboard', 'Goals calendar', 'Daily research feed', 'First checklist', 'Nothing is saved'].map(x => <li key={x}>{x}</li>)}</ul>
              <CtaLink onClick={guest} tone="ghost">Try the demo</CtaLink>
            </div>
            <div className="lp-glass lp-price hi lp-tilt rv" style={{ ['--d' as string]: '80ms' }} {...tp}>
              <p className="nm">Standard</p>
              <p className="pr">${PRICES.standard}<small>/ month</small></p>
              <ul>{[`Up to ${LIMITS.standard} profiles`, 'Every tool, saved to the cloud', 'Your own palette per profile', 'Separate data per profile'].map(x => <li key={x}>{x}</li>)}</ul>
              <CtaLink href="/login?tab=signup">Sign up</CtaLink>
            </div>
            <div className="lp-dark lp-price lp-tilt rv" style={{ ['--d' as string]: '160ms' }} {...tp}>
              <p className="nm">Premium</p>
              <p className="pr">${PRICES.premium}<small>/ month</small></p>
              <ul>{[`Up to ${LIMITS.premium} profiles`, 'Everything in Standard', 'Built for multi-brand creators'].map(x => <li key={x}>{x}</li>)}</ul>
              <CtaLink href="/login?tab=signup" tone="gold">Sign up</CtaLink>
            </div>
          </div>
          <p className="lp-note rv">
            Your fee covers the Content OS app and storage. Live platform data and AI research use third-party services (for example Claude, vidIQ and Meta&apos;s API)
            that can need their own paid plans. The full disclaimer is shown before you pay.
          </p>
        </section>
      </div>

      <footer className="lp-foot">
        <span className="lp-logo">Content OS</span><span style={{ flex: 1 }} />
        <button type="button" onClick={guest}>Guest demo</button>
        <Link href="/login">Log in</Link>
        <Link href="/login?tab=signup">Sign up</Link>
      </footer>
    </div>
  )
}
