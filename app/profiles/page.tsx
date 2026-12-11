'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { PROFILES, THEMES, FONT_CHOICES, registerProfiles, type ProfileDef } from '@/lib/profiles'
import { useSession, loadSession, signOut } from '@/lib/session'
import { PLAN_LABEL, PRICES } from '@/lib/plans'
import { toast } from '@/lib/toast'
import { useStore } from '@/lib/store'
import { fmtNum } from '@/lib/dates'

function isDark(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (r * 299 + g * 587 + b * 114) / 1000 < 150
}

interface Peek { scripts: number; followers?: number }
function peek(id: string): Peek | null {
  try {
    const raw = localStorage.getItem(`content-system-store:${id}`)
    if (!raw) return null
    const d = JSON.parse(raw)
    const igs = (d.metrics ?? []).filter((m: { platform: string; followers?: number }) => m.followers != null)
    return { scripts: d.scripts?.length ?? 0, followers: igs.length ? igs[igs.length - 1].followers : undefined }
  } catch { return null }
}

function Card({ p, i, stats, onPick }: { p: ProfileDef; i: number; stats: Peek | null; onPick: () => void }) {
  const c = p.palette
  // Card surface = the profile's dominant colour; if that is a light cotton, use its dark neutral.
  const bg = isDark(c.dominant) || c.dominant !== c.light ? c.dominant : c.dark
  const fg = isDark(bg) ? '#fff' : c.dark
  const sub = isDark(bg) ? 'rgba(255,255,255,.72)' : 'rgba(0,0,0,.6)'
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
      whileHover={{ y: -4 }} onClick={onPick}
      className="text-left rounded-2xl overflow-hidden flex flex-col w-full h-full"
      style={{ background: bg, color: fg, boxShadow: '0 10px 30px rgba(0,0,0,.18)', minHeight: 210 }}>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[.18em]" style={{ color: sub }}>PROFILE {String(i + 1).padStart(2, '0')}</span>
          <span className="text-lg" style={{ color: sub }}>↗</span>
        </div>
        <h2 className="text-[30px] font-bold tracking-tight mt-4 leading-none" style={{ fontFamily: p.font }}>{p.name}</h2>
        <p className="text-xs mt-0.5 font-medium" style={{ color: sub }}>{p.handle ? `@${p.handle}` : 'handle not set yet'}</p>
        <p className="text-[13px] mt-3 leading-snug" style={{ color: sub }}>{p.tagline}</p>
        <div className="mt-auto pt-4 flex items-center gap-4 text-[11px] font-semibold" style={{ color: sub }}>
          {stats ? <><span>{stats.scripts} scripts</span>{stats.followers != null && <span>{fmtNum(stats.followers)} followers</span>}</> : <span>New workspace</span>}
        </div>
      </div>
      {/* 60 / 30 / 10 palette strip */}
      <div className="flex h-2.5">
        <span style={{ flex: 6, background: c.dominant, borderTop: '1px solid rgba(255,255,255,.2)' }} />
        <span style={{ flex: 1.5, background: c.light }} />
        <span style={{ flex: 1.5, background: c.dark }} />
        <span style={{ flex: 0.6, background: c.accent1 }} />
        <span style={{ flex: 0.6, background: c.accent2 }} />
      </div>
    </motion.button>
  )
}


function AddProfile({ limit, used, plan, onOpen }: { limit: number; used: number; plan?: string; onOpen: () => void }) {
  const full = used >= limit
  return (
    <button onClick={full ? undefined : onOpen} disabled={full}
      className="rounded-2xl flex flex-col items-center justify-center text-center p-6"
      style={{ minHeight: 210, border: '2px dashed rgba(255,255,255,.25)', color: 'rgba(255,255,255,.8)', cursor: full ? 'default' : 'pointer' }}>
      <span className="text-4xl leading-none">{full ? '⌂' : '+'}</span>
      <span className="mt-3 font-bold">{full ? 'Profile limit reached' : 'Add a profile'}</span>
      <span className="text-xs mt-1 max-w-[220px]" style={{ color: 'rgba(255,255,255,.55)' }}>
        {full && plan === 'standard'
          ? `Standard includes ${limit}. Upgrade to Premium ($${PRICES.premium}/month) for up to 9.`
          : full ? `You have all ${limit} profiles.` : `${used} of ${limit} used · its own palette, data and tools`}
      </span>
      {full && plan === 'standard' && <Link href="/account" className="mt-3 text-xs font-bold underline underline-offset-2" style={{ color: '#fff' }}>Upgrade →</Link>}
    </button>
  )
}

function NewProfileModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [tagline, setTagline] = useState('')
  const [theme, setTheme] = useState(THEMES[0].id)
  const [custom, setCustom] = useState('')
  const [font, setFont] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const lab = 'text-[11px] font-bold uppercase tracking-wider mb-1.5 block'

  async function create() {
    setErr(''); setBusy(true)
    try {
      const r = await fetch('/api/account/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, handle, tagline, theme, primary: custom, font }) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not create the profile.'); setBusy(false); return }
      onCreated()
    } catch { setErr('Network error.'); setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,.6)' }} onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl p-6 max-h-[90vh] overflow-y-auto" style={{ background: '#17171A', color: '#fff', border: '1px solid rgba(255,255,255,.12)' }} onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold">New profile</h2>
        <div className="space-y-4 mt-5">
          <div><label className={lab} style={{ color: 'rgba(255,255,255,.5)' }}>Profile name</label><input className="cs-input" style={{ background: '#222', color: '#fff', borderColor: '#333' }} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My Studio" autoFocus /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lab} style={{ color: 'rgba(255,255,255,.5)' }}>Instagram handle</label><input className="cs-input" style={{ background: '#222', color: '#fff', borderColor: '#333' }} value={handle} onChange={e => setHandle(e.target.value)} placeholder="optional" /></div>
            <div><label className={lab} style={{ color: 'rgba(255,255,255,.5)' }}>Headline font</label>
              <select className="cs-input" style={{ background: '#222', color: '#fff', borderColor: '#333' }} value={font} onChange={e => setFont(e.target.value)}>
                <option value="">Match the colour theme</option>{FONT_CHOICES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select></div>
          </div>
          <div><label className={lab} style={{ color: 'rgba(255,255,255,.5)' }}>One-line description</label><input className="cs-input" style={{ background: '#222', color: '#fff', borderColor: '#333' }} value={tagline} onChange={e => setTagline(e.target.value)} placeholder="What is this profile about?" /></div>
          <div>
            <label className={lab} style={{ color: 'rgba(255,255,255,.5)' }}>Colour theme</label>
            <div className="grid grid-cols-4 gap-2">
              {THEMES.map(t => (
                <button key={t.id} type="button" onClick={() => { setTheme(t.id); setCustom('') }} className="rounded-md overflow-hidden text-left"
                  style={{ outline: theme === t.id && !custom ? '2px solid #fff' : '1px solid rgba(255,255,255,.15)', outlineOffset: 1 }}>
                  <div className="flex h-9"><span style={{ flex: 6, background: t.palette.dominant }} /><span style={{ flex: 2, background: t.palette.light }} /><span style={{ flex: 1.5, background: t.palette.dark }} /><span style={{ flex: 1, background: t.palette.accent1 }} /></div>
                  <div className="text-[10px] font-semibold px-1.5 py-1" style={{ background: '#222' }}>{t.label}</div>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 mt-3 text-xs" style={{ color: 'rgba(255,255,255,.6)' }}>
              <span>Or your own main colour:</span>
              <input type="color" value={custom || '#C2552B'} onChange={e => setCustom(e.target.value)} style={{ width: 34, height: 26, background: 'none', border: 0 }} />
              {custom && <button className="underline" onClick={() => setCustom('')}>clear</button>}
            </div>
          </div>
        </div>
        {err && <p className="text-xs font-semibold mt-4" style={{ color: '#FF8A80' }}>{err}</p>}
        <div className="flex gap-3 mt-6">
          <button className="cs-btn flex-1 py-2.5" disabled={busy || name.trim().length < 2} onClick={create}>{busy ? 'Creating…' : 'Create profile'}</button>
          <button className="px-4 rounded-md text-sm font-semibold" style={{ border: '1px solid rgba(255,255,255,.2)' }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

export default function ProfilePicker() {
  const router = useRouter()
  const switchProfile = useStore(s => s.switchProfile)
  const { loaded, role, active, plan, limit, profiles, email } = useSession()
  const [stats, setStats] = useState<Record<string, Peek | null>>({})
  const [adding, setAdding] = useState(false)

  const list: ProfileDef[] = role === 'owner' ? PROFILES : profiles

  useEffect(() => {
    if (!loaded) return
    if (role === 'none') router.replace('/login')
    else if (role === 'guest') router.replace('/demo')
    else if (role === 'user' && !active) router.replace('/account')
  }, [loaded, role, active, router])

  useEffect(() => { setStats(Object.fromEntries(list.map(p => [p.id, peek(p.id)]))) }, [list.length]) // eslint-disable-line react-hooks/exhaustive-deps

  function pick(id: string) { switchProfile(id); router.push('/strategy') }

  async function remove(p: ProfileDef) {
    if (!confirm(`Remove “${p.name}” from your account? It frees a slot; the profile will no longer be reachable.`)) return
    const r = await fetch(`/api/account/profiles?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
    if (r.ok) { await loadSession(); toast('Profile removed') }
  }

  if (!loaded || role === 'none' || role === 'guest') return <div className="min-h-screen" style={{ background: '#0F0F10' }} />

  return (
    <div className="min-h-screen" style={{ background: '#0F0F10' }}>
      <div className="max-w-6xl mx-auto px-6 py-14">
        <div className="flex items-center gap-4 text-[12px] font-semibold" style={{ color: 'rgba(255,255,255,.6)' }}>
          <p className="text-[11px] font-bold tracking-[.25em]" style={{ color: 'rgba(255,255,255,.45)' }}>CONTENT OS</p>
          <span className="flex-1" />
          {role === 'owner' && <Link href="/admin" className="underline underline-offset-2">Admin</Link>}
          {role === 'user' && <Link href="/account" className="underline underline-offset-2">{email} · {plan ? PLAN_LABEL[plan] : ''}</Link>}
          <button onClick={signOut} className="underline underline-offset-2">Sign out</button>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-6 text-white">Choose a profile</h1>
        <p className="mt-3 text-sm max-w-xl" style={{ color: 'rgba(255,255,255,.55)' }}>
          {role === 'owner'
            ? 'One umbrella, nine complete workspaces. Each profile has its own strategy dashboard, calendars, scripts, research, moodboard and platform data — nothing is shared between them.'
            : 'Every profile is a complete, separate workspace with its own palette, data and tools — nothing is shared between them.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {list.map((p, i) => (
            <div key={p.id} className="relative h-full">
              <Card p={p} i={i} stats={stats[p.id] ?? null} onPick={() => pick(p.id)} />
              {role === 'user' && <button onClick={() => remove(p)} title="Remove profile" className="absolute top-3 right-12 text-[11px] font-bold px-2 py-0.5 rounded" style={{ background: 'rgba(0,0,0,.25)', color: '#fff' }}>remove</button>}
            </div>
          ))}
          {role === 'user' && <AddProfile limit={limit} used={profiles.length} plan={plan} onOpen={() => setAdding(true)} />}
        </div>
        {role === 'user' && list.length === 0 && <p className="mt-6 text-sm" style={{ color: 'rgba(255,255,255,.6)' }}>Welcome! Create your first profile to start.</p>}
      </div>
      {adding && <NewProfileModal onClose={() => setAdding(false)} onCreated={async () => { setAdding(false); const s = await loadSession(); registerProfiles(s.profiles); toast('Profile created') }} />}
    </div>
  )
}
