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

export default function ConnectionsPage() {
  const profileId = useStore(s => s.profileId)!
  const p = getProfile(profileId)
  const connections = useStore(s => s.connections)
  const patch = useStore(s => s.patch)
  const { metrics, posts } = useMerged()
  const [status, setStatus] = useState<{ configured: Record<string, boolean>; ingest: boolean } | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [ig, setIg] = useState<{ appConfigured: boolean; connected: boolean; username: string | null } | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({ platform: 'instagram', date: todayKey() })
  const key = envKey(profileId)

  useEffect(() => {
    fetch(`/api/sync?profile=${profileId}`).then(r => r.json()).then(setStatus).catch(() => {})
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
  }

  function saveLog() {
    const snap: MetricSnapshot = { id: uuid(), platform: draft.platform as Platform, date: draft.date || todayKey(), source: 'manual' }
    FIELDS.forEach(([f]) => { const v = num(draft[f] ?? ''); if (v !== undefined) (snap as unknown as Record<string, unknown>)[f] = v })
    patch(d => ({ metrics: [...d.metrics.filter(m => !(m.platform === snap.platform && m.date === snap.date)), snap] }))
    toast('Snapshot saved'); setLogOpen(false); setDraft({ platform: draft.platform, date: todayKey() })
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
            const n = metrics.filter(m => m.platform === pl.id).length
            const pn = posts.filter(x => x.platform === pl.id).length
            return (
              <div key={pl.id} className="pf-card">
                <div className="flex items-center justify-between mb-3">
                  <h3>{pl.label}</h3>
                  <span className="chip" style={{ background: api ? 'rgba(30,138,76,.1)' : undefined, color: api ? '#1E8A4C' : undefined }}>
                    {api ? 'API connected' : n || pn ? 'Fed by ingest / manual' : 'Not connected'}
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
        <div className="grid grid-cols-2 gap-3">
          <Field label="Platform">
            <select className="cs-input" value={draft.platform} onChange={e => setDraft({ ...draft, platform: e.target.value })}>
              {PLATFORMS.map(pl => <option key={pl.id} value={pl.id}>{pl.label}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className="cs-input" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></Field>
          {FIELDS.map(([f, label]) => (
            <Field key={f} label={label}><input className="cs-input" inputMode="numeric" value={draft[f] ?? ''} onChange={e => setDraft({ ...draft, [f]: e.target.value })} /></Field>
          ))}
        </div>
        <button className="cs-btn w-full" onClick={saveLog}>Save snapshot</button>
      </Modal>
    </div>
  )
}
