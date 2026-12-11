'use client'
import { useDesign } from '@/lib/design'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PROFILES, THEMES, FONT_CHOICES, DEFAULT_CATEGORIES, registerProfiles, type ProfileDef } from '@/lib/profiles'
import { useStore } from '@/lib/store'
import { fmtNum } from '@/lib/dates'
import { useSession, loadSession, signOut } from '@/lib/session'
import { PLAN_LABEL, PRICES } from '@/lib/plans'
import { toast } from '@/lib/toast'
import { Modal, Field } from '@/components/pf/ui'
import { profileImg } from '@/lib/cine'
import { ArrowUpRight } from 'lucide-react'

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

function ProfileCard({ p, stats, onPick, onRemove, onEdit }: { p: ProfileDef; stats: Peek | null; onPick: () => void; onRemove?: () => void; onEdit?: () => void }) {
  const c = p.palette
  return (
    <div className="relative">
      <button onClick={onPick} className="cine w-full" style={{ ['--img' as string]: `url(${profileImg(p.id)})` }}>
        <span className="cine-img" aria-hidden />
        <span className="cine-top">
          <span className="cine-tag">{p.handle ? `@${p.handle}` : 'Handle not set yet'}</span>
          <span className="cine-go" aria-hidden><ArrowUpRight size={18} /></span>
        </span>
        <span className="cine-info">
          <h3 title={p.name}>{p.name}</h3>
          <p>{p.tagline}</p>
          <span className="cine-meta">
            <span className="flex gap-1" aria-label="Profile palette">
              {[c.dominant, c.accent1, c.accent2].map((x, i) => <i key={i} style={{ background: x }} />)}
            </span>
            {stats ? <><span>{stats.scripts} scripts</span>{stats.followers != null && <span>{fmtNum(stats.followers)} followers</span>}</> : <span>New workspace</span>}
          </span>
        </span>
      </button>
      {onRemove && (
        <span className="absolute top-3 right-14 flex gap-1.5" style={{ zIndex: 3 }}>
          {onEdit && <button onClick={onEdit} className="text-[12px] px-3 py-1 rounded-full" style={{ color: '#fff', background: 'rgba(8,24,30,.55)', border: '1px solid rgba(255,255,255,.4)' }} title={`Edit ${p.name}`}>Edit</button>}
          <button onClick={onRemove} className="text-[12px] px-3 py-1 rounded-full" style={{ color: '#fff', background: 'rgba(8,24,30,.55)', border: '1px solid rgba(255,255,255,.4)' }} title={`Remove ${p.name}`}>Remove</button>
        </span>
      )}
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

function ProfileModal({ open, editing, onClose, onSaved }: { open: boolean; editing: ProfileDef | null; onClose: () => void; onSaved: (edited: boolean) => void }) {
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [tagline, setTagline] = useState('')
  const [theme, setTheme] = useState(THEMES[0].id)
  const [custom, setCustom] = useState('')
  const [font, setFont] = useState('')
  const [cats, setCats] = useState<string[]>(DEFAULT_CATEGORIES)
  const [catIn, setCatIn] = useState('')
  const [qs, setQs] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setErr(''); setBusy(false); setCatIn('')
    if (editing) {
      setName(editing.name); setHandle(editing.handle); setTagline(editing.tagline); setTheme(''); setCustom(''); setFont('')
      setCats(editing.categories)
      setQs(editing.questions.map(q => q.q).join('\n'))
    } else {
      setName(''); setHandle(''); setTagline(''); setTheme(THEMES[0].id); setCustom(''); setFont(''); setCats(DEFAULT_CATEGORIES); setQs('')
    }
  }, [open, editing])

  function addCat() {
    const t = catIn.trim().slice(0, 40)
    if (t && !cats.some(c => c.toLowerCase() === t.toLowerCase()) && cats.length < 12) setCats([...cats, t])
    setCatIn('')
  }

  async function save() {
    if (busy) return
    setErr(''); setBusy(true)
    const questions = qs.split('\n').map(q => q.trim()).filter(Boolean).map(q => ({ q }))
    // Edit keeps the saved colours unless a theme or custom colour was picked again.
    const payload = { name, handle, tagline, theme: editing && !theme ? '' : theme, primary: custom, font, categories: cats, questions }
    try {
      const url = editing ? `/api/account/profiles?id=${encodeURIComponent(editing.id)}` : '/api/account/profiles'
      const r = await fetch(url, { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const d = await r.json()
      if (!r.ok || !d.ok) { setErr(d.error || 'Could not save the profile.'); setBusy(false); return }
      setBusy(false)
      onSaved(!!editing)
    } catch { setErr('Network error — your entries are kept, try again.'); setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? `Edit ${editing.name}` : 'New profile'} width={560}>
      <Field label="Profile name"><input className="cs-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My Studio" autoFocus maxLength={40} /></Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Instagram @handle"><input className="cs-input" value={handle} onChange={e => setHandle(e.target.value)} placeholder="optional — used to sync analytics" maxLength={31} autoCapitalize="none" autoCorrect="off" /></Field>
        <Field label="Headline font">
          <select className="cs-input" value={font} onChange={e => setFont(e.target.value)}>
            <option value="">{editing ? 'Keep current' : 'Match the colour theme'}</option>{FONT_CHOICES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Field>
      </div>
      <Field label="One-line description"><input className="cs-input" value={tagline} onChange={e => setTagline(e.target.value)} placeholder="What is this profile about?" maxLength={90} /></Field>
      <Field label={editing ? 'Colour theme (pick one to change it)' : 'Colour theme'}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
          <input type="color" aria-label="Custom main colour" value={custom || '#C2552B'} onChange={e => { setCustom(e.target.value); setTheme('') }} style={{ width: 36, height: 28, background: 'none', border: 0 }} />
          {custom && <button className="underline" onClick={() => { setCustom(''); if (!editing) setTheme(THEMES[0].id) }}>Clear</button>}
        </div>
      </Field>
      <Field label="Content categories">
        <div className="flex flex-wrap gap-2">
          {cats.map(c => (
            <span key={c} className="inline-flex items-center gap-1 rounded-full text-[13px] pl-3 pr-1.5 py-1" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
              {c}<button type="button" aria-label={`Remove ${c}`} onClick={() => setCats(cats.filter(x => x !== c))} className="w-5 h-5 rounded-full leading-none" style={{ color: 'var(--text-2)' }}>×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <input className="cs-input" value={catIn} onChange={e => setCatIn(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCat() } }} placeholder="Add a category, press Enter" maxLength={40} />
          <button type="button" className="cs-btn-outline px-4" onClick={addCat}>Add</button>
        </div>
        {editing && <p className="text-[12px] mt-1" style={{ color: 'var(--text-2)' }}>Categories already in your workspace are managed on the Categories page; this list seeds new ones.</p>}
      </Field>
      <Field label="Shooting-brief questions (optional, one per line)">
        <textarea className="cs-input" rows={4} value={qs} onChange={e => setQs(e.target.value)} placeholder={'Leave empty to use the standard six questions, e.g.\nWhere can you shoot?\nWho appears on camera?'} />
      </Field>
      {err && <p role="alert" className="text-[13px] font-medium" style={{ color: 'var(--error)' }}>{err}</p>}
      <div className="flex gap-3 pt-2">
        <button className="cs-btn flex-1" disabled={busy || name.trim().length < 2} onClick={save}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create profile'}</button>
        <button className="cs-btn-outline px-5" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  )
}

export default function ProfilePicker() {
  useDesign(s => s.rev)
  const router = useRouter()
  const switchProfile = useStore(s => s.switchProfile)
  const { loaded, role, active, plan, limit, profiles, email } = useSession()
  const [stats, setStats] = useState<Record<string, Peek | null>>({})
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<ProfileDef | null>(null)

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
    if (!confirm(`Delete “${p.name}”? Its strategy, scripts, references and synced data are erased permanently. This cannot be undone.`)) return
    const r = await fetch(`/api/account/profiles?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
    if (r.ok) { await loadSession(); toast('Profile deleted') } else toast('Could not remove the profile', 'error')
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
          {list.map(p => <ProfileCard key={p.id} p={p} stats={stats[p.id] ?? null} onPick={() => pick(p.id)} onRemove={role === 'user' ? () => remove(p) : undefined} onEdit={role === 'user' ? () => { setEditing(p); setAdding(true) } : undefined} />)}
          {role === 'user' && <AddProfile limit={limit} used={profiles.length} plan={plan} onOpen={() => { setEditing(null); setAdding(true) }} />}
        </div>
        {role === 'user' && list.length === 0 && <p className="mt-6 text-[14px]" style={{ color: 'var(--text-2)' }}>Welcome. Create your first profile to start.</p>}
      </div>
      <ProfileModal open={adding} editing={editing} onClose={() => { setAdding(false); setEditing(null) }} onSaved={async edited => { setAdding(false); setEditing(null); const s = await loadSession(); registerProfiles(s.profiles); toast(edited ? 'Profile updated' : 'Profile created') }} />
    </div>
  )
}
