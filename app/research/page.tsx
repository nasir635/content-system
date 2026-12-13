'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import type { ResearchItem, ResearchStatus, ResearchType, Script } from '@/lib/types'
import { useMerged } from '@/lib/analytics'
import { todayKey } from '@/lib/dates'
import { PageTop, Modal, Field, Empty } from '@/components/pf/ui'
import { toast } from '@/lib/toast'
import { useSession } from '@/lib/session'
import { isMillionViral } from '@/lib/viral'

const TYPES: { id: ResearchType | 'all'; label: string }[] = [
  { id: 'all', label: 'Everything' }, { id: 'hook', label: 'Hooks' }, { id: 'topic', label: 'Topics' },
  { id: 'script', label: 'Scripts from viral videos' }, { id: 'arc', label: 'Story arcs' }, { id: 'viral', label: 'Viral breakdowns' },
]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default function ResearchPage() {
  const guest = useSession(s => s.role === 'guest')
  const profileId = useStore(s => s.profileId)!
  const p = getProfile(profileId)!
  const patch = useStore(s => s.patch)
  const router = useRouter()
  const { research } = useMerged()
  const [type, setType] = useState<ResearchType | 'all'>('all')
  const categories = useStore(s => s.categories)
  const [cat, setCat] = useState<string>('all')
  const [scope, setScope] = useState<'viral' | 'today' | 'new' | 'saved' | 'all'>('new')
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const loadFeed = useStore(s => s.loadFeed)
  const [promptOpen, setPromptOpen] = useState(false)
  const [draft, setDraft] = useState({ type: 'hook' as ResearchType, title: '', body: '', sourceUrl: '', videoUrl: '' })

  const today = todayKey()
  const shown = research.filter(r =>
    (type === 'all' || r.type === type) &&
    (cat === 'all' || (r.category ?? 'General').toLowerCase() === cat.toLowerCase()) &&
    (scope === 'viral' ? isMillionViral(r) && r.status !== 'dismissed'
      : scope === 'all' ? r.status !== 'dismissed'
      : scope === 'today' ? r.date === today && r.status !== 'dismissed'
      : scope === 'saved' ? r.status === 'saved' || r.status === 'used'
      : r.status === 'new'))

  const setStatus = (id: string, st: ResearchStatus) => patch(d => ({ researchState: { ...d.researchState, [id]: st } }))

  function toScript(r: ResearchItem) {
    const now = new Date().toISOString()
    const content = `<h2>${esc(r.title)}</h2><p>${esc(r.body).replace(/\n/g, '<br>')}</p>` +
      (r.videoUrl || r.sourceUrl ? `<p><em>Source: <a href="${esc(r.videoUrl || r.sourceUrl || '')}">${esc(r.videoUrl || r.sourceUrl || '')}</a>${r.sourceHandle ? ` (@${esc(r.sourceHandle)})` : ''}</em></p>` : '')
    const s: Script = { id: uuid(), title: r.title.slice(0, 80), category: '', status: 'draft', content, visualRefs: [], music: [], createdAt: now, updatedAt: now }
    useStore.getState().addScript(s)
    setStatus(r.id, 'used')
    toast('Draft script created')
    router.push(`/scripts/${s.id}`)
  }

  async function refresh() {
    setBusy(true)
    try {
      const res = await fetch(`/api/research?profile=${profileId}`, { method: 'POST' }); const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'Failed')
      await loadFeed(); setScope('today')
      toast(j.added ? `Added ${j.added} items (${j.sources.trends} trends, ${j.sources.news} news, ${j.sources.videos} videos, ${j.sources.ideas} ideas)` : 'Nothing new found right now', j.added ? undefined : 'error')
    } catch (e) { toast((e as Error).message, 'error') }
    setBusy(false)
  }

  function add() {
    if (!draft.title.trim()) return
    const item: ResearchItem = { id: uuid(), date: today, type: draft.type, title: draft.title.trim(), body: draft.body, sourceUrl: draft.sourceUrl || undefined, videoUrl: draft.videoUrl || undefined, manual: true, platform: 'instagram' }
    patch(d => ({ research: [item, ...d.research] }))
    setAddOpen(false); setDraft({ type: 'hook', title: '', body: '', sourceUrl: '', videoUrl: '' }); toast('Idea added')
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const agentPrompt = `You are the daily research agent for the "${p.name}" profile (${p.tagline}).
Instagram is the main research platform${p.handle ? ` (account @${p.handle})` : ''}; also check TikTok.

1. Use the vidIQ connector (instagram_tiktok_outlier_search, watch_shortform_content, video_transcript) and Sandcastle / any other available research connector to find reels from the last 7 days that are outliers in these niches: ${p.research.join(', ')}.
2. For each of the 5–8 best outliers, extract: the exact first-3-second hook (visual, spoken, on-screen text), the story arc, and a clean script transcript.
3. Also pull this profile's own numbers (vidiq_ig_profile, vidiq_ig_profile_reels, vidiq_tiktok_profile and the *_my_account_analytics tools if connected).
4. POST everything as JSON to ${origin}/api/ingest with header "x-ingest-key: <INGEST_SECRET>":
{
  "profile": "${profileId}",
  "metrics":  [{ "id": "ig-YYYY-MM-DD", "platform": "instagram", "date": "YYYY-MM-DD", "followers": 0, "reach": 0, "views": 0, "profileVisits": 0, "interactions": 0 }],
  "posts":    [{ "id": "...", "platform": "instagram", "url": "...", "caption": "...", "type": "reel", "postedAt": "ISO", "views": 0, "likes": 0, "comments": 0, "shares": 0, "saves": 0 }],
  "research": [{ "id": "stable-unique-id", "date": "YYYY-MM-DD", "type": "hook|topic|script|arc|viral", "title": "...", "body": "...", "sourceUrl": "...", "sourceHandle": "...", "videoUrl": "...", "stats": "1.2M views · 8x channel avg", "platform": "instagram" }]
}
Every research item must name its source video. Aim for ~5 hooks, 5 topics, 3 scripts, 3 story arcs, 3 viral breakdowns per day.`

  return (
    <div className="pf-page">
      <PageTop title="Daily Research" sub={`Fresh hooks, topics, scripts & arcs for ${p.name} — Instagram first`}>
        {!guest && <button className="cs-btn-outline" disabled={busy} onClick={refresh}>{busy ? 'Researching…' : '⟳ Refresh research'}</button>}
        {!guest && <button className="cs-btn-outline" onClick={() => setPromptOpen(true)}>Automate</button>}
        {!guest && <button className="cs-btn" onClick={() => setAddOpen(true)}>+ Add idea</button>}
      </PageTop>
      <div className="pf-body space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {TYPES.map(t => <button key={t.id} className="pf-pill" data-on={type === t.id} onClick={() => setType(t.id)}>{t.label}</button>)}
          <span className="flex-1" />
          {(['viral', 'today', 'new', 'saved', 'all'] as const).map(s => <button key={s} className="pf-pill" data-on={scope === s} onClick={() => setScope(s)} style={{ textTransform: 'capitalize' }}>{s === 'viral' ? '🔥 Viral 1M+' : s}</button>)}
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Filter by category">
            <span className="text-[11px] font-bold tracking-widest" style={{ color: 'var(--muted)' }}>CATEGORY</span>
            <button className="pf-pill" data-on={cat === 'all'} onClick={() => setCat('all')}>All</button>
            {categories.map(c => <button key={c.id} className="pf-pill" data-on={cat === c.name} onClick={() => setCat(c.name)}>{c.name} ({research.filter(r => r.status !== 'dismissed' && (r.category ?? '').toLowerCase() === c.name.toLowerCase()).length})</button>)}
            <button className="pf-pill" data-on={cat === 'General'} onClick={() => setCat('General')}>General</button>
          </div>
        )}

        {shown.length === 0 ? (
          <div className="pf-card"><Empty title="Nothing here yet" hint="Ideas appear when the daily research agent ingests them, or when you add your own. Click Automate for the one-time setup.">
            <button className="cs-btn mt-2" onClick={() => setPromptOpen(true)}>Set up daily research</button>
          </Empty></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {shown.map(r => (
              <div key={r.id} className="pf-card">
                <div className="flex items-center gap-2 mb-2">
                  <span className="chip" style={{ textTransform: 'capitalize' }}>{r.type}</span>
                  <span className="chip" title="Content category this idea serves">{r.category ?? 'General'}</span>
                  <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{r.date}{r.sourceHandle ? ` · @${r.sourceHandle}` : ''}</span>
                  {r.stats && <span className="text-[11px] font-semibold" style={{ color: 'var(--pf-primary)' }}>{r.stats}</span>}
                  {r.status !== 'new' && <span className="chip ml-auto">{r.status}</span>}
                </div>
                <h3 className="text-[15px]">{r.title}</h3>
                {r.body && <p className="text-[13px] mt-2 whitespace-pre-wrap" style={{ color: 'var(--text-2)' }}>{r.body}</p>}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {r.videoUrl && <a className="pf-pill" href={r.videoUrl} target="_blank" rel="noreferrer">▶ Source video</a>}
                  {r.sourceUrl && r.sourceUrl !== r.videoUrl && <a className="pf-pill" href={r.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a>}
                  <span className="flex-1" />
                  {guest ? <a className="pf-pill" href="/locked?f=%2Fscripts">🔒 Script</a> : <button className="pf-pill" onClick={() => toScript(r)}>→ Script</button>}
                  <button className="pf-pill" onClick={() => setStatus(r.id, r.status === 'saved' ? 'new' : 'saved')}>{r.status === 'saved' ? '★ Saved' : '☆ Save'}</button>
                  <button className="pf-pill" onClick={() => setStatus(r.id, 'dismissed')}>✕</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add an idea manually">
        <Field label="Type">
          <select className="cs-input" value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as ResearchType })}>
            {TYPES.filter(t => t.id !== 'all').map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Title / hook"><input className="cs-input" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></Field>
        <Field label="Details / script"><textarea className="cs-input" rows={5} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} /></Field>
        <Field label="Source video URL"><input className="cs-input" value={draft.videoUrl} onChange={e => setDraft({ ...draft, videoUrl: e.target.value })} placeholder="https://instagram.com/reel/…" /></Field>
        <button className="cs-btn w-full" onClick={add}>Add</button>
      </Modal>

      <Modal open={promptOpen} onClose={() => setPromptOpen(false)} title="Automate the daily research" width={720}>
        <p className="text-xs" style={{ color: 'var(--text-2)' }}>
          Schedule this as a daily Claude task (it has the vidIQ / Sandcastle connectors). Set <code>INGEST_SECRET</code> in your Vercel env, and give the same value to the task.
          Everything it posts lands only in <b>{p.name}</b>.
        </p>
        <textarea readOnly className="cs-input" rows={16} value={agentPrompt} style={{ fontFamily: 'monospace', fontSize: 11.5 }} />
        <button className="cs-btn w-full" onClick={() => { navigator.clipboard.writeText(agentPrompt); toast('Prompt copied') }}>Copy prompt</button>
      </Modal>
    </div>
  )
}
