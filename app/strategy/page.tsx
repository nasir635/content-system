'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { PLATFORMS, type Platform } from '@/lib/types'
import { useMerged, kpis, followerSeries, scoreOf, engagementOf } from '@/lib/analytics'
import { fmtNum, pct, todayKey, addDays, WEEKDAYS } from '@/lib/dates'
import { PageTop } from '@/components/pf/ui'
import { LineChart, HBars } from '@/components/pf/charts'
import { SyncButton } from '@/components/pf/SyncButton'
import { useSession } from '@/lib/session'
import { toast } from '@/lib/toast'
import { strategyContext } from '@/lib/strategyClient'

function Kpi({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'up' | 'down' }) {
  return (
    <div className="pf-kpi">
      <span className="pf-label">{label}</span>
      <b style={{ color: tone === 'up' ? 'var(--success)' : tone === 'down' ? 'var(--error)' : undefined }}>{value}</b>
      {note && <small>{note}</small>}
    </div>
  )
}

export default function StrategyPage() {
  const profileId = useStore(s => s.profileId)
  const p = getProfile(profileId)
  const { scripts, shoots, postSlots, days, checkRuns, connections, inspirations, legacyImported } = useStore()
  const importLegacy = useStore(s => s.importLegacy)
  const isOwner = useSession(s => s.role === 'owner')
  const guest = useSession(s => s.role === 'guest')
  const { metrics, posts, research } = useMerged()
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const [range, setRange] = useState(30)
  const [writing, setWriting] = useState(false)
  const latestStrategy = research.filter(r => r.id.startsWith('strat-')).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0]
  async function writeStrategy() {
    setWriting(true)
    try {
      const r = await fetch(`/api/strategy?profile=${profileId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ context: strategyContext(metrics, posts, research) }) })
      const j = await r.json()
      if (j.noAi) { toast('Writing a strategy needs a free AI key (Gemini, OpenRouter or Groq) added in Vercel.', 'error'); return }
      if (!r.ok) throw new Error(j.error || 'Failed')
      await useStore.getState().loadFeed(); toast('Strategy updated')
    } catch (e) { toast((e as Error).message, 'error') } finally { setWriting(false) }
  }

  const k = kpis(metrics, posts, platform, range)
  const series = followerSeries(metrics, platform, Math.max(range, 30))
  const scoped = posts.filter(x => (platform === 'all' || x.platform === platform) && x.postedAt.slice(0, 10) >= addDays(todayKey(), -range))
  const top = [...scoped].sort((a, b) => scoreOf(b) - scoreOf(a)).slice(0, 8)

  // performance by format & by weekday
  const byType = new Map<string, number[]>()
  scoped.forEach(x => byType.set(x.type, [...(byType.get(x.type) ?? []), scoreOf(x)]))
  const typeRows = [...byType.entries()].map(([label, v]) => ({ label: `${label} (${v.length})`, value: v.reduce((a, b) => a + b, 0) / v.length }))
  const byDay = Array(7).fill(0).map(() => [] as number[])
  scoped.forEach(x => byDay[new Date(x.postedAt).getDay()].push(scoreOf(x)))
  const dayRows = byDay.map((v, i) => ({ label: WEEKDAYS[i], value: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, note: v.length ? `${fmtNum(Math.round(v.reduce((a, b) => a + b, 0) / v.length))} · ${v.length} posts` : '—' }))

  const today = todayKey()
  const todayCell = days.find(d => d.date === today)
  const upcoming = postSlots.filter(s => s.date >= today && s.date <= addDays(today, 7) && s.status !== 'posted').sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
  const newResearch = research.filter(r => r.status === 'new').slice(0, 4)
  const lastAfter = [...checkRuns].filter(r => r.phase === 'after-post').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]

  // simple rule-based coaching from the data above
  const advice: string[] = []
  const lastPost = posts[0]
  if (!k.hasData) advice.push('Connect at least one platform (or log a snapshot) so the dashboard has numbers to analyse.')
  if (lastPost && (Date.now() - new Date(lastPost.postedAt).getTime()) / 86400000 > 4) advice.push(`Last post was ${Math.floor((Date.now() - new Date(lastPost.postedAt).getTime()) / 86400000)} days ago — check the posting calendar.`)
  if (k.followRate !== undefined && k.followRate < 10) advice.push(`Profile → follow conversion is ${pct(k.followRate)} (benchmark 10–20%). Audit bio, pinned posts and top-9 grid.`)
  if (typeRows.length > 1) { const best = [...typeRows].sort((a, b) => b.value - a.value)[0]; advice.push(`Best format this period: ${best.label.replace(/ \(\d+\)/, '')} — avg ${fmtNum(Math.round(best.value))}.`) }
  if (scripts.filter(s => s.status === 'ready').length === 0) advice.push('No scripts are marked “ready” — shoots depend on scripts being finished first.')
  if (!upcoming.length) advice.push('Nothing is scheduled in the next 7 days — fill the posting calendar from your weekly template.')
  if (!research.length) advice.push('No daily research yet — see Daily Research to set up the automated feed.')

  const igConn = connections.find(c => c.platform === 'instagram')

  return (
    <div className="pf-page">
      <PageTop title="Strategy" sub={`${p?.name ?? ''}${igConn?.handle ? ` · @${igConn.handle}` : ''}${p?.tagline ? ` — ${p.tagline}` : ''}`}>
        <SyncButton />
      </PageTop>
      <div className="pf-body space-y-5">

        <div className="pf-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3>Strategy from your numbers</h3>
              <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Written from your snapshots, posts and research, and your creative identity.{latestStrategy ? ` Last updated ${latestStrategy.date}.` : ''}</p>
            </div>
            <button className="cs-btn" disabled={writing || guest} onClick={writeStrategy}>{writing ? 'Writing…' : latestStrategy ? 'Update strategy' : 'Write my strategy'}</button>
          </div>
          {latestStrategy ? <p className="text-[13.5px] mt-3 whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text)' }}>{latestStrategy.body}</p>
            : <p className="text-[13px] mt-3" style={{ color: 'var(--text-2)' }}>No strategy yet. Log a snapshot with your screenshots on the Connections page, or press the button.</p>}
        </div>

        {isOwner && !legacyImported && scripts.length === 0 && inspirations.length === 0 && (
          <div className="pf-card flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3>Bring over your existing workspace?</h3>
              <p className="text-[14px] mt-1" style={{ color: 'var(--muted)' }}>Your original scripts, inspirations, references and plans (from before profiles existed) can be copied into this profile. Do this for the profile they belong to.</p>
            </div>
            <div className="flex gap-2">
              <button className="cs-btn-outline" onClick={() => useStore.getState().patch(() => ({ legacyImported: true }))}>Not here</button>
              <button className="cs-btn" onClick={async () => { const n = await importLegacy(); toast(n ? `Imported ${n} items` : 'No previous data found') }}>Import</button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button className="pf-pill" data-on={platform === 'all'} onClick={() => setPlatform('all')}>All platforms</button>
          {PLATFORMS.map(pl => <button key={pl.id} className="pf-pill" data-on={platform === pl.id} onClick={() => setPlatform(pl.id)}>{pl.label}</button>)}
          <span className="flex-1" />
          {[7, 30, 90].map(d => <button key={d} className="pf-pill" data-on={range === d} onClick={() => setRange(d)}>{d}d</button>)}
        </div>

        {!k.hasData && (
          <div className="pf-card flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <h3>No platform data yet</h3>
              <p className="text-[14px] mt-1.5" style={{ color: 'var(--text-2)' }}>Metrics appear here once this profile has data. Add its Instagram, TikTok, Pinterest and Facebook handles in Connections, then use Sync now — or log a snapshot by hand, or let the daily research agent ingest data.</p>
            </div>
            <Link href="/connections" className="cs-btn inline-flex items-center px-5">Open Connections</Link>
          </div>
        )}

        {k.hasData && (<>
        {/* KPI grid — everything an Instagram dashboard offers */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi label="Followers" value={fmtNum(k.followers)} />
          <Kpi label={`Net followers · ${range}d`} value={k.netFollowers === undefined ? '—' : `${k.netFollowers > 0 ? '+' : ''}${fmtNum(k.netFollowers)}`} tone={k.netFollowers === undefined ? undefined : k.netFollowers >= 0 ? 'up' : 'down'} />
          <Kpi label="Reach" value={fmtNum(k.reach)} note="latest period" />
          <Kpi label="Views" value={fmtNum(k.views)} note="plays + impressions" />
          <Kpi label="Profile visits" value={fmtNum(k.profileVisits)} />
          <Kpi label="Accounts engaged" value={fmtNum(k.accountsEngaged)} />
          <Kpi label="Interactions" value={fmtNum(k.interactions)} />
          <Kpi label="Engagement rate" value={pct(k.engagementRate)} note="interactions ÷ reach" />
          <Kpi label="Saves" value={fmtNum(k.saves)} />
          <Kpi label="Shares" value={fmtNum(k.shares)} />
          <Kpi label="Website clicks" value={fmtNum(k.websiteClicks)} />
          <Kpi label="Profile → follow" value={pct(k.followRate)} note="benchmark 10–20%" />
          <Kpi label={`Posts · ${range}d`} value={String(k.posts)} />
          <Kpi label="Avg views / post" value={fmtNum(k.avgViews !== undefined ? Math.round(k.avgViews) : undefined)} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="pf-card lg:col-span-2">
            <h3 className="mb-3">Follower growth</h3>
            <LineChart data={series} />
          </div>
          <div className="pf-card">
            <h3 className="mb-3">Avg performance by format</h3>
            <HBars rows={typeRows} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="pf-card lg:col-span-2 overflow-x-auto">
            <h3 className="mb-3">Top posts · last {range} days</h3>
            {top.length === 0 ? <p className="text-xs" style={{ color: 'var(--muted)' }}>No posts in this window.</p> : (
              <table className="pf-table">
                <thead><tr><th></th><th>Post</th><th>Views/Reach</th><th>Likes</th><th>Saves</th><th>Shares</th><th>Eng.</th></tr></thead>
                <tbody>
                  {top.map(x => (
                    <tr key={`${x.platform}${x.id}`}>
                      <td style={{ width: 48 }}>
                        {x.thumbnail
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={x.thumbnail} alt="" style={{ width: 40, height: 52, objectFit: 'cover', borderRadius: 4 }} />
                          : <div style={{ width: 40, height: 52, borderRadius: 4, background: 'var(--pf-light)' }} />}
                      </td>
                      <td style={{ maxWidth: 260 }}>
                        <a href={x.url} target="_blank" rel="noreferrer" className="font-semibold line-clamp-2" style={{ color: 'var(--text)' }}>{x.caption.slice(0, 90) || x.url}</a>
                        <span className="chip mt-1">{x.platform} · {x.type}</span>
                      </td>
                      <td className="font-bold">{fmtNum(scoreOf(x))}</td>
                      <td>{fmtNum(x.likes)}</td><td>{fmtNum(x.saves)}</td><td>{fmtNum(x.shares)}</td>
                      <td>{fmtNum(engagementOf(x))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="pf-card">
            <h3 className="mb-3">Best posting days</h3>
            <HBars rows={dayRows} color="var(--pf-a1)" />
          </div>
        </div>

        </>)}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="pf-card">
            <h3 className="mb-3">Today</h3>
            <p className="pf-label mb-1">Goal</p>
            <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text)' }}>{todayCell?.goal || <span style={{ color: 'var(--muted)', fontWeight: 400 }}>No goal set — open the Goals Calendar.</span>}</p>
            {(todayCell?.tasks ?? []).slice(0, 6).map(t => <p key={t.id} className="text-xs py-0.5" style={{ color: t.done ? 'var(--muted)' : 'var(--text)', textDecoration: t.done ? 'line-through' : 'none' }}>{t.done ? '☑' : '☐'} {t.text}</p>)}
            <Link href="/calendar" className="text-xs font-semibold mt-3 inline-block" style={{ color: 'var(--pf-primary)' }}>Open calendar →</Link>
          </div>
          <div className="pf-card">
            <h3 className="mb-3">Next 7 days · posting</h3>
            {upcoming.length === 0 ? <p className="text-xs" style={{ color: 'var(--muted)' }}>Nothing scheduled.</p> : upcoming.slice(0, 7).map(s => (
              <p key={s.id} className="text-xs py-1" style={{ color: 'var(--text)' }}><b>{s.date.slice(5)}</b> {s.time} · <span className="chip">{s.platform} {s.format}</span> {s.title}</p>
            ))}
            <Link href="/posting" className="text-xs font-semibold mt-3 inline-block" style={{ color: 'var(--pf-primary)' }}>Posting calendar →</Link>
          </div>
          <div className="pf-card">
            <h3 className="mb-3">Production pipeline</h3>
            <HBars rows={[
              { label: 'Scripts · draft', value: scripts.filter(s => s.status === 'draft').length },
              { label: 'Scripts · ready', value: scripts.filter(s => s.status === 'ready').length },
              { label: 'Scripts · shot', value: scripts.filter(s => s.status === 'shot').length },
              { label: 'Shoots · to do', value: shoots.filter(s => s.status === 'todo').length },
              { label: 'Shoots · prepped', value: shoots.filter(s => s.status === 'prepped').length },
            ]} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="pf-card">
            <div className="flex justify-between items-center mb-3"><h3>Fresh from today’s research</h3><Link href="/research" className="text-xs font-semibold" style={{ color: 'var(--pf-primary)' }}>See all →</Link></div>
            {newResearch.length === 0 ? <p className="text-xs" style={{ color: 'var(--muted)' }}>No new ideas yet. The daily research feed fills this.</p> : newResearch.map(r => (
              <div key={r.id} className="py-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                <span className="chip">{r.type}</span>
                <p className="text-[13px] font-semibold mt-1" style={{ color: 'var(--text)' }}>{r.title}</p>
              </div>
            ))}
          </div>
          <div className="pf-card">
            <h3 className="mb-3">Coach notes</h3>
            <ul className="space-y-2">
              {advice.map((a, i) => <li key={i} className="text-[13px] flex gap-2" style={{ color: 'var(--text)' }}><span style={{ color: 'var(--pf-primary)' }}>●</span>{a}</li>)}
              {lastAfter && <li className="text-[13px] flex gap-2"><span style={{ color: 'var(--pf-primary)' }}>●</span>Latest post-mortem: “{lastAfter.title}” → {lastAfter.values.scenario ? `Scenario ${lastAfter.values.scenario}` : 'not diagnosed yet'}.</li>}
              {!advice.length && !lastAfter && <li className="text-xs" style={{ color: 'var(--muted)' }}>All clear — keep posting.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
