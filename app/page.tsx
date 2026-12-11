'use client'
import { useDesign } from '@/lib/design'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BarChart3, CalendarDays, Search, ListChecks, LogIn, UserPlus, Play, KeyRound, Camera, Send, FileText, Palette, ShieldCheck, Target, ClipboardCheck } from 'lucide-react'
import { PROFILES } from '@/lib/profiles'
import { profileImg, img } from '@/lib/cine'
import { startGuest } from '@/lib/session'
import { PRICES, LIMITS } from '@/lib/plans'
import { Showcase } from '@/components/landing/Showcase'
import { FogScene } from '@/components/landing/FogScene'
import './landing.css'

const FEATURES = [
  [BarChart3, 'Strategy dashboard', 'Followers, net growth, reach, views, engagement, saves, shares, best days and top posts — per profile, per platform.'],
  [Search, 'Daily research', 'Fresh hooks, topics, scripts pulled from viral videos and story arcs — every idea names its source video.'],
  [Target, 'Goals calendar', 'A one-month grid with a goal and tasks for every day. Reset it for next month in one tap.'],
  [Camera, 'Shooting requirements', 'Answer a few questions per profile and get shoot cards: where, when, what to prep, how to sort footage.'],
  [Send, 'Posting calendar', 'Slots from your weekly template, statuses from planned to posted, one-click “fill the month”.'],
  [FileText, 'Scripts with status', 'A full writing editor. Draft → ready to shoot → shot, with categories per profile.'],
  [ClipboardCheck, 'Three checklists', 'Before writing, before posting (with an in-browser video analyser) and after posting (with a diagnosis).'],
  [Palette, 'Moodboards', 'Pinterest boards and Cosmos clusters per profile, previewed right inside the system.'],
  [ShieldCheck, 'Nothing shared', 'Each profile has its own data, colours and tools. Mix nothing, miss nothing.'],
] as const

const STEPS = [
  ['1', 'Sign up and pay by bank deposit', 'Pick a plan, send the deposit, tell us the reference.'],
  ['2', 'Get your code by email', 'Once your deposit is confirmed, your personal login code arrives within 24 hours.'],
  ['3', 'Add your profiles', 'Log in with your email and code, then create your own profiles — each one fully separate.'],
]

const FEAT_IMG = ['strategy', 'research', 'planner', 'shooting', 'posting', 'scripts', 'checks', 'moodboard', 'settings']
const STEP_IMG = ['posting', 'connections', 'overview']

export default function Landing() {
  useDesign(s => s.rev)
  const [sel, setSel] = useState(0)
  const [auto, setAuto] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!auto) return
    timer.current = setInterval(() => setSel(s => (s + 1) % PROFILES.length), 4200)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [auto])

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
        el.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3))
        el.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3))
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { io.disconnect(); window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])

  function tilt(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const t = e.currentTarget, r = t.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    t.style.transform = `perspective(900px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg) translateY(-5px)`
  }
  function untilt(e: React.PointerEvent<HTMLElement>) { e.currentTarget.style.transform = '' }
  const tp = { onPointerMove: tilt, onPointerLeave: untilt }

  function guest(to = '/strategy') { startGuest(); window.location.href = to }

  return (
    <div ref={root} className="lp">
      <div className="dev-wrap">
        <main className="dev">
          <FogScene />
          <div className="dev-in">
            <div className="dev-top">
              <Link href="/login" className="rbtn" aria-label="Log in"><LogIn /></Link>
              <span className="t">Content OS</span>
              <Link href="/login?tab=signup" className="rbtn" aria-label="Sign up"><UserPlus /></Link>
            </div>

            <div className="dev-main">
            <h1 className="dev-brand">content os</h1>
            <p className="dev-welcome">Welcome</p>
            <p className="dev-sub">A studio for every account you run. Plan, shoot, post and learn, one profile at a time.</p>

            <div className="dev-actions">
              <Link href="/login?tab=signup" className="pill">Sign up</Link>
              <button type="button" className="rbtn" onClick={() => guest()} aria-label="Try the guest demo"><Play /></button>
              <Link href="/login" className="rbtn" aria-label="Log in with your code"><KeyRound /></Link>
            </div>
            <p className="dev-actions cap" style={{ marginTop: 10 }}>From ${PRICES.standard} / month · bank deposit · non-refundable</p>
            </div>

            <div className="dev-side">
            <div className="dev-list">
              <div className="dev-item"><h3>Plan</h3><p>Strategy dashboard, goals calendar and daily research for each profile.</p></div>
              <div className="dev-item"><h3>Shoot</h3><p>Shooting requirements, scripts with status and moodboards.</p></div>
              <div className="dev-item"><h3>Post and learn</h3><p>Posting calendar, three checklists and a diagnosis after posting.</p></div>
            </div>

            <div className="dev-tiles">
              <button type="button" className="tile" onClick={() => guest('/strategy')}><BarChart3 />Strategy</button>
              <button type="button" className="tile" onClick={() => guest('/calendar')}><CalendarDays />Calendar</button>
              <button type="button" className="tile" onClick={() => guest('/research')}><Search />Research</button>
              <button type="button" className="tile" onClick={() => guest('/before-post')}><ListChecks />Checks</button>
            </div>
            </div>
          </div>
          <div className="dev-sheen" />
        </main>
      </div>

      <div className="lp-wrap">
        <section className="lp-sec">
          <div className="rv">
            <p className="lp-kick">Nine example profiles</p>
            <h2 className="lp-h2">Pick a profile and watch the system re-dress itself</h2>
            <p className="lp-sub">Each profile has its own palette and typeface. The demo below shows the one you choose.</p>
          </div>
          <div className="lp-grid3">
            {PROFILES.map((q, i) => (
              <button key={q.id} type="button" aria-pressed={i === sel} onClick={() => { setAuto(false); setSel(i) }}
                className="cine rv" style={{ ['--d' as string]: `${(i % 3) * 80}ms`, ['--img' as string]: `url(${profileImg(q.id)})` }}>
                <span className="cine-img" aria-hidden="true" />
                <span className="cine-top"><span className="cine-tag">{String(i + 1).padStart(2, '0')}</span></span>
                <span className="cine-info"><h3>{q.name}</h3><p>{q.tagline}</p></span>
              </button>
            ))}
          </div>
          <div className="lp-demo rv">
            <Showcase selected={sel} onSelect={setSel} onInteract={() => setAuto(false)} hideSelector />
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-kick">What's inside</p>
            <h2 className="lp-h2">Everything a profile needs</h2>
          </div>
          <div className="lp-bento">
            {FEATURES.map(([Icon, t, d], i) => (
              <div key={t} className={`${i === 0 ? 'glass-dark big' : 'glass'} lp-f lp-tilt cine-side rv`} style={{ ['--d' as string]: `${(i % 4) * 70}ms`, ['--side-img' as string]: `url(${img(FEAT_IMG[i])})` }} {...tp}>
                <div>
                  <span className="ic"><Icon size={22} aria-hidden="true" /></span>
                  <h3>{t}</h3>
                </div>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-kick">Three steps</p>
            <h2 className="lp-h2">How you get in</h2>
          </div>
          <div className="lp-grid3">
            {STEPS.map(([n, t, d], i) => (
              <div key={n} className="glass lp-step lp-tilt cine-side rv" style={{ ['--d' as string]: `${i * 90}ms`, ['--side-img' as string]: `url(${img(STEP_IMG[i])})` }} {...tp}>
                <span className="n" aria-hidden="true">{n}</span>
                <div><h3>{t}</h3><p>{d}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-sec">
          <div className="rv">
            <p className="lp-kick">Monthly only · bank deposit · non-refundable</p>
            <h2 className="lp-h2">Simple pricing</h2>
            <p className="lp-sub">There is no yearly plan.</p>
          </div>
          <div className="lp-grid3">
            <div className="glass lp-price lp-tilt rv" {...tp}>
              <p className="nm">Guest</p>
              <p className="pr">Free<small>sample-data demo</small></p>
              <ul>{['Strategy dashboard', 'Goals calendar', 'Daily research feed', 'First checklist', 'Nothing is saved'].map(x => <li key={x}>{x}</li>)}</ul>
              <button type="button" className="pill glass" onClick={() => guest()}>Try the demo</button>
            </div>
            <div className="glass lp-price hi lp-tilt rv" style={{ ['--d' as string]: '80ms' }} {...tp}>
              <p className="nm">Standard</p>
              <p className="pr">${PRICES.standard}<small>/ month</small></p>
              <ul>{[`Up to ${LIMITS.standard} profiles`, 'Every tool, saved to the cloud', 'Your own palette per profile', 'Separate data per profile'].map(x => <li key={x}>{x}</li>)}</ul>
              <Link href="/login?tab=signup" className="pill">Sign up</Link>
            </div>
            <div className="glass-dark lp-price lp-tilt rv" style={{ ['--d' as string]: '160ms' }} {...tp}>
              <p className="nm">Premium</p>
              <p className="pr">${PRICES.premium}<small>/ month</small></p>
              <ul>{[`Up to ${LIMITS.premium} profiles`, 'Everything in Standard', 'Built for multi-brand creators'].map(x => <li key={x}>{x}</li>)}</ul>
              <Link href="/login?tab=signup" className="pill" style={{ background: '#fff', color: '#12303A', boxShadow: 'none' }}>Sign up</Link>
            </div>
          </div>
          <p className="lp-note rv">
            Your fee covers the Content OS app and storage. Live platform data and AI research use third-party services (for example Claude, vidIQ and Meta&apos;s API)
            that can need their own paid plans. The full disclaimer is shown before you pay.
          </p>
        </section>
      </div>

      <footer className="lp-foot">
        <span style={{ fontSize: 18, fontWeight: 500 }}>Content OS</span><a href="/img/credits.json" style={{ fontSize: 12, opacity: .8 }}>Photos: CC0 / public domain, via Openverse</a><span style={{ flex: 1 }} />
        <button type="button" onClick={() => guest()}>Guest demo</button>
        <Link href="/login">Log in</Link>
        <Link href="/login?tab=signup">Sign up</Link>
      </footer>
    </div>
  )
}
