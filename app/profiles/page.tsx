'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PROFILES, THEMES, FONT_CHOICES, registerProfiles, type ProfileDef } from '@/lib/profiles'
import { readableAccent } from '@/lib/theme'
import { useStore } from '@/lib/store'
import { fmtNum } from '@/lib/dates'
import { useSession, loadSession, signOut } from '@/lib/session'
import { PLAN_LABEL, PRICES } from '@/lib/plans'
import { toast } from '@/lib/toast'
import { Modal, Field } from '@/components/pf/ui'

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

function ProfileCard({ p, stats, onPick, onRemove }: { p: ProfileDef; stats: Peek | null; onPick: () => void; onRemove?: () => void }) {
  const c = p.palette
  const accent = readableAccent(c.primary)
  return (
    <div className="pf-card fx-lift group" style={{ padding: 0, overflow: 'hidden' }}>
      <span aria-hidden className="absolute pointer-events-none transition-transform duration-500 group-hover:scale-125" style={{ width: 100, height: 100, borderRadius: '50%', right: -24, top: -30, background: `radial-gradient(circle at 35% 30%, #fff 0, ${c.dominant === c.light ? c.accent1 : c.dominant} 62%)` }} />
      <button onClick={onPick} className="block w-full text-left" style={{ padding: 'var(--s5)', borderRadius: 'inherit' }}>
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-[12px] flex items-center justify-center text-[18px] font-semibold text-white flex-shrink-0 transition-transform duration-200 group-hover:scale-105" style={{ background: accent }}>
            {p.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold truncate" title={p.name}>{p.name}</h2>
            <p className="text-[13px] truncate" style={{ color: 'var(--text-2)' }}>{p.handle ? `@${p.handle}` : 'Handle not set yet'}</p>
          </div>
        </div>
        <p className="text-[14px] mt-4 leading-snug" style={{ color: 'var(--text-2)', minHeight: 40 }}>{p.tagline}</p>
        <div className="mt-4 flex items-center gap-4 text-[13px]" style={{ color: 'var(--muted)' }}>
          <span className="flex gap-1" aria-label="Profile palette">
            {[c.dominant, c.light, c.dark, c.accent1, c.accent2].map((x, i) => <i key={i} className="w-3 h-3 rounded-full" style={{ background: x, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.12)' }} />)}
          </span>
          <span className="flex-1" />
          {stats ? <><span>{stats.scripts} scripts</span>{stats.followers != null && <span>{fmtNum(stats.followers)} followers</span>}</> : <span>New workspace</span>}
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: accent }}>→</span>
        </div>
      </button>
      {onRemove && <button onClick={onRemove} className="absolute top-3 right-3 text-[13px] px-2 py-1 rounded-md" style={{ color: 'var(--muted)', zIndex: 2 }} title={`Remove ${p.name}`}>Remove</button>}
    </div>
  )
}

function AddProfile({ limit, used, plan, onOpen }: { limit: number; used: number; plan?: string; onOpen: () => void }) {
  const full = used >= limit
  return (
    <div className={`rounded-[14px] flex flex-col items-center justify-center text-center p-6 ${full ? '' : 'fx'}`} style={{ minHeight: 200, border: '1.5px dashed var(--border-strong)' }}>
      <button onClick={onOpen} disabled={full} className="flex flex-col items-center disabled:cursor-default">
        <span className="text-3xl leading-none" style={{ color: full ? 'var(--muted)' : 'var(--primary)' }}>{full ? '–' : '+'}</span>
        <span className="mt-2 font-semibold">{full ? 'Profile limit reached' : 'Add a profile'}</span>
      </button>
      <p className="text-[13px] mt-1 max-w-[240px]" style={{ color: 'var(--text-2)' }}>
        {full && plan === 'standard' ? `Standard includes ${limit}. Premium ($${PRICES.premium}/month) allows up to 9.` : full ? `You have all ${limit} profiles.` : `${used} of ${limit} used · its own palette, data and tools`}
      </p>
      {full && plan === 'standard' && <Link href="/account" className="cs-btn mt-3 inline-flex items-center px-4">Upgrade to Premium</Link>}
    </div>
  )
}

function NewProfileModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [tagline, setTagline] = useState('')
  const [theme, setTheme] = useState(THEMES[0].id)
  const [custom, setCustom] = useState('')
  const [font, setFont] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function create() {
    if (busy) return
    setErr(''); setBusy(true)
    try {
      const r = await fetch('/api/account/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, handle, tagline, theme, primary: custom, font }) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not create the profile.'); setBusy(false); return }
      setName(''); setHandle(''); setTagline(''); setBusy(false)
      onCreated()
    } catch { setErr('Network error — your entries are kept, try again.'); setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="New profile" width={520}>
      <Field label="Profile name"><input className="cs-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My Studio" autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Instagram handle"><input className="cs-input" value={handle} onChange={e => setHandle(e.target.value)} placeholder="optional" /></Field>
        <Field label="Headline font">
          <select className="cs-input" value={font} onChange={e => setFont(e.target.value)}>
            <option value="">Match the colour theme</option>{FONT_CHOICES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Field>
      </div>
      <Field label="One-line description"><input className="cs-input" value={tagline} onChange={e => setTagline(e.target.value)} placeholder="What is this profile about?" /></Field>
      <Field label="Colour theme">
        <div className="grid grid-cols-4 gap-2">
          {THEMES.map(t => (
            <button key={t.id} type="button" onClick={() => { setTheme(t.id); setCustom('') }} aria-pressed={theme === t.id && !custom}
              className="rounded-[10px] overflow-hidden text-left transition-shadow" style={{ boxShadow: theme === t.id && !custom ? '0 0 0 2px var(--primary)' : '0 0 0 1px var(--border-strong)' }}>
              <div className="flex h-8"><span style={{ flex: 5, background: t.palette.dominant }} /><span style={{ flex: 2, background: t.palette.light }} /><span style={{ flex: 1.5, background: t.palette.dark }} /><span style={{ flex: 1, background: t.palette.accent1 }} /></div>
              <div className="text-[12px] px-1.5 py-1 truncate" style={{ background: 'var(--card)' }}>{t.label}</div>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-3 text-[13px]" style={{ color: 'var(--text-2)' }}>
          <span>Or your own main colour</span>
          <input type="color" aria-label="Custom main colour" value={custom || '#C2552B'} onChange={e => setCustom(e.target.value)} style={{ width: 36, height: 28, background: 'none', border: 0 }} />
          {custom && <button className="underline" onClick={() => setCustom('')}>Clear</button>}
        </div>
      </Field>
      {err && <p role="alert" className="text-[13px] font-medium" style={{ color: 'var(--error)' }}>{err}</p>}
      <div className="flex gap-3 pt-2">
        <button className="cs-btn flex-1" disabled={busy || name.trim().length < 2} onClick={create}>{busy ? 'Creating…' : 'Create profile'}</button>
        <button className="cs-btn-outline px-5" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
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
    if (r.ok) { await loadSession(); toast('Profile removed') } else toast('Could not remove the profile', 'error')
  }

  if (!loaded || role === 'none' || role === 'guest') return <div className="min-h-screen" style={{ background: 'var(--bg)' }} />

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center gap-5 text-[13px]" style={{ color: 'var(--text-2)' }}>
          <Link href="/" className="text-[18px] font-semibold" style={{ color: 'var(--text)' }}>Content OS</Link>
          <span className="flex-1" />
          {role === 'owner' && <Link href="/admin" className="underline underline-offset-2 hover:text-[color:var(--text)]">Admin</Link>}
          {role === 'user' && <Link href="/account" className="underline underline-offset-2 hover:text-[color:var(--text)]">{email}{plan ? ` · ${PLAN_LABEL[plan]}` : ''}</Link>}
          <button onClick={signOut} className="underline underline-offset-2 hover:text-[color:var(--text)]">Sign out</button>
        </div>
        <h1 className="text-[32px] font-semibold tracking-tight mt-10">Choose a profile</h1>
        <p className="mt-2 text-[15px] max-w-xl" style={{ color: 'var(--text-2)' }}>
          {role === 'owner'
            ? 'Nine complete workspaces under one roof. Each profile keeps its own strategy, calendars, scripts, research, moodboard and platform data — nothing is shared.'
            : 'Every profile is a complete, separate workspace with its own palette, data and tools — nothing is shared between them.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
          {list.map(p => <ProfileCard key={p.id} p={p} stats={stats[p.id] ?? null} onPick={() => pick(p.id)} onRemove={role === 'user' ? () => remove(p) : undefined} />)}
          {role === 'user' && <AddProfile limit={limit} used={profiles.length} plan={plan} onOpen={() => setAdding(true)} />}
        </div>
        {role === 'user' && list.length === 0 && <p className="mt-6 text-[14px]" style={{ color: 'var(--text-2)' }}>Welcome. Create your first profile to start.</p>}
      </div>
      <NewProfileModal open={adding} onClose={() => setAdding(false)} onCreated={async () => { setAdding(false); const s = await loadSession(); registerProfiles(s.profiles); toast('Profile created') }} />
    </div>
  )
}
