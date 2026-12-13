'use client'
import { useEffect, useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import { envKey, getProfile } from '@/lib/profiles'
import { PLATFORMS, type Connection, type MetricSnapshot, type Platform } from '@/lib/types'
import { todayKey, fmtNum } from '@/lib/dates'
import { PageTop, Modal, Field, num } from '@/components/pf/ui'
import { SyncButton } from '@/components/pf/SyncButton'
import { useMerged } from '@/lib/analytics'
import { toast } from '@/lib/toast'
import { shrinkImage, strategyContext } from '@/lib/strategyClient'

const URLS: Record<Platform, (h: string) => string> = {
  instagram: h => `https://instagram.com/${h}`,
  tiktok: h => `https://www.tiktok.com/@${h}`,
  pinterest: h => `https://www.pinterest.com/${h}`,
  facebook: h => `https://facebook.com/${h}`,
}

const FIELDS: [keyof MetricSnapshot, string][] = [
  ['followers', 'Followers'], ['following', 'Following'], ['reach', 'Reach'], ['views', 'Views'],
  ['profileVisits', 'Profile visits'], ['accountsEngaged', 'Accounts engaged'], ['interactions', 'Interactions'],
  ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares'], ['saves', 'Saves'],
  ['newFollowers', 'New followers'], ['unfollows', 'Unfollows'], ['websiteClicks', 'Website clicks'],
]

// Where to find each number, per platform. Menu names change now and then; the order below is what the apps show today.
type Guide = { open: string[]; shots: string[]; where: Partial<Record<keyof MetricSnapshot, string>> }
const GUIDE: Record<Platform, Guide> = {
  instagram: {
    open: ['Open Instagram on your phone and go to your profile.', 'Tap the Professional dashboard, then Account insights.', 'Set the range to Last 30 days (use the same range every time).'],
    shots: ['Overview: accounts reached, accounts engaged, followers', 'Views tab: total views', 'Interactions tab: likes, comments, shares, saves', 'Followers tab: follows and unfollows', 'Profile activity: profile visits and link taps'],
    where: {
      followers: 'Profile header, or Overview', following: 'Profile header', reach: 'Overview: accounts reached', views: 'Views tab: total views',
      profileVisits: 'Profile activity: profile visits', accountsEngaged: 'Overview: accounts engaged', interactions: 'Interactions tab: total',
      likes: 'Interactions tab', comments: 'Interactions tab', shares: 'Interactions tab', saves: 'Interactions tab',
      newFollowers: 'Followers tab: follows', unfollows: 'Followers tab: unfollows', websiteClicks: 'Profile activity: link taps',
    },
  },
  tiktok: {
    open: ['Open TikTok, go to your profile, tap the menu (three lines).', 'Tap Creator tools, then Analytics (or open studio.tiktok.com on a computer and click Analytics).', 'Set the range to Last 28 days.'],
    shots: ['Overview: video views, profile views, likes, comments, shares', 'Followers tab: total followers and net growth', 'Content tab: your top videos'],
    where: {
      followers: 'Followers tab: total', views: 'Overview: video views', profileVisits: 'Overview: profile views', likes: 'Overview: likes',
      comments: 'Overview: comments', shares: 'Overview: shares', newFollowers: 'Followers tab: new followers',
    },
  },
  pinterest: {
    open: ['Open Pinterest and switch to your business account.', 'Go to Business hub, then Analytics, then Overview.', 'Set the date range to Last 30 days.'],
    shots: ['Overview: impressions, engagements, pin clicks, saves', 'Overview: outbound clicks', 'Audience: total audience and engaged audience'],
    where: {
      followers: 'Your profile page', views: 'Overview: impressions', reach: 'Audience: total audience', accountsEngaged: 'Audience: engaged audience',
      interactions: 'Overview: engagements', saves: 'Overview: saves', websiteClicks: 'Overview: outbound clicks',
    },
  },
  facebook: {
    open: ['Open your Facebook Page, then Professional dashboard (or Meta Business Suite).', 'Go to Insights, then Overview.', 'Set the range to Last 28 days.'],
    shots: ['Overview: reach, views, visits, interactions', 'Followers: total and net follows', 'Content: top posts with reactions, comments, shares'],
    where: {
      followers: 'Followers: total', reach: 'Overview: reach', views: 'Overview: views', profileVisits: 'Overview: Page visits',
      interactions: 'Overview: interactions', likes: 'Content: reactions', comments: 'Content: comments', shares: 'Content: shares',
      newFollowers: 'Followers: follows', unfollows: 'Followers: unfollows', websiteClicks: 'Overview: link clicks',
    },
  },
}

export default function ConnectionsPage() {
  const profileId = useStore(s => s.profileId)!
  const p = getProfile(profileId)
  const connections = useStore(s => s.connections)
  const patch = useStore(s => s.patch)
  const { metrics, posts, research } = useMerged()
  const [handleRec, setHandleRec] = useState<{ handle: string; status: string; lastSyncAt?: string; source?: string } | null>(null)
  const [shots, setShots] = useState<File[]>([])
  const [reading, setReading] = useState(false)
  const [readNote, setReadNote] = useState('')
  const [alsoStrategy, setAlsoStrategy] = useState(true)
  const [status, setStatus] = useState<{ configured: Record<string, boolean>; ingest: boolean } | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [ig, setIg] = useState<{ appConfigured: boolean; connected: boolean; username: string | null } | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({ platform: 'instagram', date: todayKey() })
  const key = envKey(profileId)

  useEffect(() => {
    fetch(`/api/sync?profile=${profileId}`).then(r => r.json()).then(setStatus).catch(() => {})
    const load = () => fetch(`/api/handle?profile=${profileId}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => setHandleRec(j && j.handle ? j : null)).catch(() => {})
    load(); const f = () => load(); window.addEventListener('cos-handle-updated', f); const t = setInterval(load, 60_000)
    return () => { window.removeEventListener('cos-handle-updated', f); clearInterval(t) }
  }, [profileId])
  useEffect(() => {
    fetch(`/api/connect/instagram?profile=${profileId}`).then(r => r.ok ? r.json() : null).then(setIg).catch(() => {})
    const m = new URLSearchParams(window.location.search).get('ig')
    if (m) { toast(m === 'connected' ? 'Instagram connected. Press Sync now.' : m, m === 'connected' ? undefined : 'error'); window.history.replaceState(null, '', '/connections') }
  }, [profileId])

  const conn = (pl: Platform): Connection => connections.find(c => c.platform === pl) ?? { platform: pl, handle: '', url: '' }
  function setConn(pl: Platform, handle: string) {
    const clean = handle.replace(/^@/, '').trim()
    const next: Connection = { ...conn(pl), platform: pl, handle: clean, url: clean ? URLS[pl](clean) : '' }
    patch(d => ({ connections: [...d.connections.filter(c => c.platform !== pl), next] }))
    if (pl === 'instagram') {
      fetch(`/api/handle?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: clean }) })
        .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not attach the account'); try { localStorage.setItem(`cos-handle:${profileId}`, clean.toLowerCase()) } catch { /* ignore */ }
          if (clean) { toast(`@${clean} is attached. Stats, colours and research for this profile are being set up now.`); window.dispatchEvent(new Event('cos-handle-updated')); setTimeout(() => window.dispatchEvent(new Event('cos-palette-updated')), 20000) }
          setHandleRec(clean ? j : null) })
        .catch(e => toast((e as Error).message, 'error'))
    }
  }

  async function readShots(files: File[]) {
    if (!files.length) return
    setReading(true); setReadNote('')
    try {
      const images = await Promise.all(files.slice(0, 6).map(f => shrinkImage(f)))
      const r = await fetch(`/api/snapshot-read?profile=${profileId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ platform: draft.platform, images }) })
      const j = await r.json()
      if (j.noAi) { setReadNote('Reading screenshots needs a free AI key (Gemini, OpenRouter or Groq) added in Vercel. Until then, type the numbers into the boxes below.'); return }
      if (!r.ok) throw new Error(j.error || 'Could not read the screenshots')
      const filled: Record<string, string> = {}
      Object.entries(j.values as Record<string, number>).forEach(([k, v]) => { filled[k] = String(v) })
      setDraft(d => ({ ...d, ...filled }))
      setReadNote(j.found ? `Read ${j.found} number${j.found === 1 ? '' : 's'}${j.range ? ` (${j.range})` : ''}. Check them against your screenshots, fix anything wrong, then save.${j.note ? ' ' + j.note : ''}` : 'No numbers could be read. Try clearer, full-screen screenshots.')
    } catch (e) { setReadNote((e as Error).message) } finally { setReading(false) }
  }

  async function updateStrategy(metricsNow: MetricSnapshot[]) {
    try {
      const r = await fetch(`/api/strategy?profile=${profileId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ context: strategyContext(metricsNow, posts, research) }) })
      const j = await r.json()
      if (j.noAi) { toast('Snapshot saved. A strategy needs a free AI key in Vercel.'); return }
      if (!r.ok) throw new Error(j.error || 'Failed')
      await useStore.getState().loadFeed()
      toast('Strategy updated. See it on the Strategy page.')
    } catch (e) { toast((e as Error).message, 'error') }
  }

  function saveLog() {
    const snap: MetricSnapshot = { id: uuid(), platform: draft.platform as Platform, date: draft.date || todayKey(), source: 'manual' }
    FIELDS.forEach(([f]) => { const v = num(draft[f] ?? ''); if (v !== undefined) (snap as unknown as Record<string, unknown>)[f] = v })
    patch(d => ({ metrics: [...d.metrics.filter(m => !(m.platform === snap.platform && m.date === snap.date)), snap] }))
    toast('Snapshot saved'); setLogOpen(false); setDraft({ platform: draft.platform, date: todayKey() }); setShots([]); setReadNote('')
    if (alsoStrategy) updateStrategy([...metrics.filter(m => !(m.platform === snap.platform && m.date === snap.date)), snap])
  }

  return (
    <div className="pf-page">
      <PageTop title="Connections" sub={`Platform accounts and data pipes for ${p?.name}`}>
        <button className="cs-btn-outline" onClick={() => setLogOpen(true)}>+ Log snapshot</button>
        <SyncButton />
      </PageTop>
      <div className="pf-body space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLATFORMS.map(pl => {
            const c = conn(pl.id)
            const api = status?.configured?.[pl.id] || (pl.id === 'instagram' && ig?.connected)
            const attached = pl.id === 'instagram' && !!handleRec
            const n = metrics.filter(m => m.platform === pl.id).length
            const pn = posts.filter(x => x.platform === pl.id).length
            return (
              <div key={pl.id} className="pf-card">
                <div className="flex items-center justify-between mb-3">
                  <h3>{pl.label}</h3>
                  <span className="chip" style={{ background: api || attached ? 'rgba(30,138,76,.1)' : undefined, color: api || attached ? '#1E8A4C' : undefined }}>
                    {api ? 'Connected' : attached ? (handleRec!.status === 'synced' ? `Attached · synced ${handleRec!.lastSyncAt ? new Date(handleRec!.lastSyncAt).toLocaleDateString() : ''}` : handleRec!.status === 'error' ? 'Attached · retrying' : 'Attached · syncing…') : n || pn ? 'Receiving data' : 'Not connected'}
                  </span>
                </div>
                <Field label="Handle">
                  <input className="cs-input" placeholder={`@${p?.handle || 'handle'}`} defaultValue={c.handle} key={c.handle}
                    onBlur={e => { if (e.target.value !== c.handle) setConn(pl.id, e.target.value) }} />
                </Field>
                {pl.id === 'instagram' && ig && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {ig.connected ? (
                      <>
                        <span className="text-[12px]" style={{ color: '#1E8A4C' }}>Connected{ig.username ? ` as @${ig.username}` : ''}</span>
                        <button className="pf-pill" onClick={async () => { await fetch(`/api/connect/instagram?profile=${profileId}`, { method: 'DELETE' }); setIg({ ...ig, connected: false, username: null }); toast('Disconnected') }}>Disconnect</button>
                      </>
                    ) : ig.appConfigured ? (
                      <a className="cs-btn" href={`/api/connect/instagram/start?profile=${profileId}`}>Connect Instagram</a>
                    ) : (
                      <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>One-click connect turns on once META_APP_ID and META_APP_SECRET are set on the server (see SETUP.md).</span>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between mt-3 text-xs" style={{ color: 'var(--muted)' }}>
                  <span>{n} snapshots · {pn} posts stored</span>
                  {c.url && <a href={c.url} target="_blank" rel="noreferrer" style={{ color: 'var(--pf-primary)', fontWeight: 600 }}>Open profile ↗</a>}
                </div>
                {metrics.filter(m => m.platform === pl.id).slice(-1).map(m => (
                  <p key={m.id} className="text-[11px] mt-2" style={{ color: 'var(--text-2)' }}>Latest ({m.date}): {fmtNum(m.followers)} followers · reach {fmtNum(m.reach)} · views {fmtNum(m.views)}</p>
                ))}
              </div>
            )
          })}
        </div>

        <div className="pf-card">
          <h3 className="mb-1">How data reaches this profile</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Three pipes, all isolated to this profile. Use any combination.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[12.5px]" style={{ color: 'var(--text)' }}>
            <div>
              <p className="font-bold mb-1">1 · Meta Graph API (Instagram + Facebook)</p>
              <p style={{ color: 'var(--text-2)' }}>Needs an Instagram Business/Creator account linked to a Facebook Page. Set on the server (Vercel → Env):</p>
              <pre className="mt-2 p-2 rounded text-[11px] overflow-x-auto" style={{ background: 'var(--bg-soft)' }}>{`IG_TOKEN_${key}\nIG_USER_ID_${key}\nFB_TOKEN_${key}\nFB_PAGE_ID_${key}`}</pre>
              <p className="mt-2" style={{ color: 'var(--text-2)' }}>“Sync now” and a daily Vercel Cron then pull followers, reach, views, profile visits, interactions, and per-post insights.</p>
            </div>
            <div>
              <p className="font-bold mb-1">2 · Daily research agent (TikTok, Pinterest, IG outliers)</p>
              <p style={{ color: 'var(--text-2)' }}>A scheduled Claude task uses the vidIQ / Sandcastle connectors and POSTs results to <code>/api/ingest</code> with your <code>INGEST_SECRET</code>. Ingest status: <b>{status?.ingest ? 'secret set ✓' : 'INGEST_SECRET missing'}</b>.</p>
              <p className="mt-2" style={{ color: 'var(--text-2)' }}>Exact prompt + payload format are on the Daily Research page.</p>
            </div>
            <div>
              <p className="font-bold mb-1">3 · Manual snapshot</p>
              <p style={{ color: 'var(--text-2)' }}>Copy numbers from any native dashboard (Instagram Insights, TikTok Studio, Pinterest Analytics) with “Log snapshot”. Works with no credentials at all.</p>
            </div>
          </div>
        </div>
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Log a platform snapshot" width={560}>
        {(() => {
          const g = GUIDE[draft.platform as Platform]
          const pl = PLATFORMS.find(x => x.id === draft.platform)
          return (
            <div className="rounded-lg p-3 mb-3 text-[12.5px] leading-relaxed" style={{ background: 'transparent', border: '1px solid var(--border-strong)', color: 'var(--text-2)' }}>
              <p className="font-bold mb-1" style={{ color: 'var(--pf-dark)' }}>Where to go on {pl?.label}</p>
              <ol className="list-decimal pl-5 space-y-0.5">{g.open.map((t, i) => <li key={i}>{t}</li>)}</ol>
              <p className="font-bold mt-2 mb-1" style={{ color: 'var(--pf-dark)' }}>Screenshot these screens</p>
              <ul className="list-disc pl-5 space-y-0.5">{g.shots.map((t, i) => <li key={i}>{t}</li>)}</ul>
              <p className="mt-2" style={{ color: 'var(--muted)' }}>Keep the screenshots as your proof, then copy each number into the matching box below. Leave a box empty if the app does not show it. Menu names can differ slightly between app versions.</p>
            </div>
          )
        })()}
        <div className="rounded-lg p-3 mb-3" style={{ background: 'var(--card)', border: '1.5px dashed var(--border-strong)' }}>
          <p className="text-[13px] font-bold mb-1" style={{ color: 'var(--pf-dark)' }}>Upload your screenshots</p>
          <p className="text-[12px] mb-2" style={{ color: 'var(--text-2)' }}>Add the screens listed above (up to 6). The numbers are read for you and filled in below. You review them, then save.</p>
          <input type="file" accept="image/*" multiple className="cs-input" disabled={reading}
            onChange={e => { const f = Array.from(e.target.files ?? []).slice(0, 6); setShots(f); e.target.value = ''; readShots(f) }} />
          {shots.length > 0 && <p className="text-[11px] mt-1.5" style={{ color: 'var(--muted)' }}>{shots.map(f => f.name).join(', ')}</p>}
          {reading && <p className="text-[12px] mt-2 font-semibold" style={{ color: 'var(--pf-primary)' }}>Reading your screenshots…</p>}
          {readNote && !reading && <p className="text-[12px] mt-2" style={{ color: 'var(--text-2)' }}>{readNote}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Platform">
            <select className="cs-input" value={draft.platform} onChange={e => setDraft({ ...draft, platform: e.target.value })}>
              {PLATFORMS.map(pl => <option key={pl.id} value={pl.id}>{pl.label}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className="cs-input" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></Field>
          {FIELDS.map(([f, label]) => {
            const hint = GUIDE[draft.platform as Platform].where[f]
            return (
              <Field key={f} label={label}>
                <input className="cs-input" inputMode="numeric" value={draft[f] ?? ''} onChange={e => setDraft({ ...draft, [f]: e.target.value })} placeholder={hint ? '' : 'not shown by this app'} />
                <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>{hint ?? 'Skip unless you track it elsewhere'}</p>
              </Field>
            )
          })}
        </div>
        <label className="flex items-center gap-2 text-[12.5px] mb-3" style={{ color: 'var(--text-2)' }}>
          <input type="checkbox" checked={alsoStrategy} onChange={e => setAlsoStrategy(e.target.checked)} />
          Also write a fresh strategy from this data after saving
        </label>
        <button className="cs-btn w-full" onClick={saveLog} disabled={reading}>Save snapshot</button>
      </Modal>
    </div>
  )
}
