'use client'
import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import type { CheckPhase, CheckRun, RefRow } from '@/lib/types'
import { PHASE_META, SECTIONS, SCENARIOS } from '@/lib/checklists'
import { PageTop, Modal, Field, Empty, num } from './ui'
import { VideoAnalyzer } from './VideoAnalyzer'
import { useMerged, scoreOf } from '@/lib/analytics'
import { pct, fmtNum } from '@/lib/dates'

const median = (xs: number[]) => { if (!xs.length) return undefined; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }

function Diagnosis({ run, set }: { run: CheckRun; set: (v: Record<string, string>) => void }) {
  const { posts } = useMerged()
  const v = run.values
  const baseline = median(posts.filter(p => p.id !== run.postId).slice(0, 12).map(scoreOf).filter(x => x > 0))
  const hold = num(v.hold3 ?? ''), reach = num(v.reach ?? ''), visits = num(v.visits ?? ''), follows = num(v.follows ?? '')
  const shares = num(v.shares ?? ''), saves = num(v.saves ?? ''), likes = num(v.likes ?? '')
  const conv = visits && follows !== undefined ? (follows / visits) * 100 : undefined
  const stageA = hold === undefined ? null : hold < 35 ? 'Hook failure — the opening didn’t stop the scroll.' : hold >= 40 ? 'Hook success — packaging worked.' : 'Borderline hook (35–40%) — test sharper openings.'
  const stageB = ({ cliff: 'Bait-and-switch: the body didn’t pay off the hook at 3–6s.', slide: 'Pacing fatigue: add a visual reset / re-hook around 10–15s.', high: 'Story & payoff success: high completion / rewatches.' } as Record<string, string>)[v.shape ?? '']
  const sig = shares !== undefined && saves !== undefined && likes !== undefined
    ? (shares >= saves ? 'Shares lead — emotional resonance / identity signalling (drives non-follower reach).' : 'Saves lead — perceived depth or aesthetic / educational value.') : null
  const reachHigh = v.reachLevel === 'high' || (v.reachLevel !== 'low' && baseline !== undefined && reach !== undefined && reach >= baseline * 1.5)
  const reachKnown = v.reachLevel === 'high' || v.reachLevel === 'low' || (baseline !== undefined && reach !== undefined)
  const rep = num(v.rep ?? '') ?? 1
  let scenario = ''
  if (reachKnown) {
    if (reachHigh) scenario = conv !== undefined && conv >= 10 ? '1' : '2'
    else if (v.shape === 'high') scenario = '3'
    else scenario = rep >= 10 ? '5' : '4'
  }
  const sc = scenario ? SCENARIOS[scenario] : null
  const input = (k: string, label: string, ph?: string) => (
    <Field label={label}><input className="cs-input" inputMode="decimal" placeholder={ph} value={v[k] ?? ''} onChange={e => set({ [k]: e.target.value })} /></Field>
  )

  return (
    <div className="pf-card space-y-4">
      <h3>Numbers & automatic diagnosis</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {input('reach', 'Reach / views')}{input('hold3', '3-sec hold rate %', 'e.g. 38')}
        {input('likes', 'Likes')}{input('shares', 'Shares / DM sends')}
        {input('saves', 'Saves')}{input('visits', 'Profile visits')}
        {input('follows', 'New follows')}{input('rep', 'Rep # (of 10)', '1')}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Retention graph shape">
          <select className="cs-input" value={v.shape ?? ''} onChange={e => set({ shape: e.target.value })}>
            <option value="">— choose —</option>
            <option value="cliff">Sharp cliff at 3–6 seconds</option>
            <option value="slide">Gradual mid-video slide</option>
            <option value="high">High completion / rewatches</option>
          </select>
        </Field>
        <Field label={`Reach vs your normal${baseline ? ` (median ≈ ${fmtNum(baseline)})` : ''}`}>
          <select className="cs-input" value={v.reachLevel ?? 'auto'} onChange={e => set({ reachLevel: e.target.value })}>
            <option value="auto">Auto (≥ 1.5× median = high)</option><option value="high">High</option><option value="low">Low</option>
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
        <div className="rounded-lg p-3" style={{ background: 'var(--pf-light)' }}><p className="pf-label mb-1">Stage A · hook</p>{stageA ?? <span style={{ color: 'var(--muted)' }}>Enter the 3-sec hold rate.</span>}</div>
        <div className="rounded-lg p-3" style={{ background: 'var(--pf-light)' }}><p className="pf-label mb-1">Stage B · retention</p>{stageB ?? <span style={{ color: 'var(--muted)' }}>Pick the retention shape.</span>}</div>
        <div className="rounded-lg p-3" style={{ background: 'var(--pf-light)' }}><p className="pf-label mb-1">Stage C · signals</p>{sig ?? <span style={{ color: 'var(--muted)' }}>Enter likes, shares, saves.</span>}</div>
      </div>
      <div className="rounded-lg p-3" style={{ background: 'var(--primary-soft)', border: '1px solid var(--pf-primary)' }}>
        <p className="pf-label mb-1">Profile conversion</p>
        <p className="text-sm font-bold" style={{ color: 'var(--pf-dark)' }}>{conv !== undefined ? `${pct(conv)} (follows ÷ visits)` : '—'}{conv !== undefined && <span className="font-normal text-xs ml-2" style={{ color: 'var(--text-2)' }}>{conv >= 10 ? 'Meets the 10–20% benchmark.' : 'Below 10% — the video worked but the storefront leaked: check expectation mismatch, bio clarity, pinned posts (boxes above).'}</span>}</p>
      </div>
      {sc ? (
        <div className="rounded-lg p-4" style={{ background: 'var(--pf-dark)', color: '#fff' }}>
          <p className="text-[10px] font-bold tracking-widest opacity-70">NEXT-VIDEO DECISION · SCENARIO {scenario}</p>
          <p className="font-bold mt-1">{sc.name}</p>
          <p className="text-[13px] mt-1 opacity-90">{sc.action}</p>
          <button className="mt-3 pf-pill" onClick={() => set({ scenario })}>{v.scenario === scenario ? '✓ Saved to dashboard' : 'Save decision'}</button>
        </div>
      ) : <p className="text-xs" style={{ color: 'var(--muted)' }}>Enter reach and pick the retention shape to get the next-video decision.</p>}
    </div>
  )
}

function RefTable({ run, save }: { run: CheckRun; save: (refs: RefRow[]) => void }) {
  const rows = run.refs ?? []
  const upd = (id: string, p: Partial<RefRow>) => save(rows.map(r => r.id === id ? { ...r, ...p } : r))
  return (
    <div className="pf-card overflow-x-auto">
      <div className="flex items-center justify-between mb-2"><h3>Reference hook log ({rows.length}/15)</h3>
        <button className="cs-btn-outline" onClick={() => save([...rows, { id: uuid(), url: '', format: '', visual: '', spoken: '', text: '' }])}>+ reference</button></div>
      {rows.length === 0 ? <p className="text-xs" style={{ color: 'var(--muted)' }}>Add 10–15 top-performing posts on this topic and log their first 3 seconds.</p> : (
        <table className="pf-table"><thead><tr><th>#</th><th>Post URL</th><th>Format</th><th>Visual hook</th><th>Spoken hook</th><th>Text hook (3–6 words)</th><th></th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.id}><td>{i + 1}</td>
              {(['url', 'format', 'visual', 'spoken', 'text'] as const).map(k => <td key={k}><input className="pf-field" style={{ border: '1px solid var(--border)' }} value={r[k]} onChange={e => upd(r.id, { [k]: e.target.value })} /></td>)}
              <td><button style={{ color: 'var(--muted)' }} onClick={() => save(rows.filter(x => x.id !== r.id))}>✕</button></td></tr>
          ))}</tbody></table>
      )}
    </div>
  )
}

export function CheckRunner({ phase }: { phase: CheckPhase }) {
  const meta = PHASE_META[phase]
  const sections = SECTIONS[phase]
  const { checkRuns, scripts } = useStore()
  const patch = useStore(s => s.patch)
  const { posts } = useMerged()
  const runs = checkRuns.filter(r => r.phase === phase).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const [selId, setSelId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [nt, setNt] = useState({ title: '', scriptId: '', postId: '' })
  const run = runs.find(r => r.id === selId) ?? runs[0]

  const update = (id: string, fn: (r: CheckRun) => CheckRun) =>
    patch(d => ({ checkRuns: d.checkRuns.map(r => r.id === id ? { ...fn(r), updatedAt: new Date().toISOString() } : r) }))
  const total = sections.reduce((a, s) => a + s.items.length, 0)
  const done = run ? sections.reduce((a, s) => a + s.items.filter(i => run.ticks[i.id]).length, 0) : 0

  function create() {
    const post = posts.find(p => `${p.platform}|${p.id}` === nt.postId)
    const script = scripts.find(s => s.id === nt.scriptId)
    const r: CheckRun = {
      id: uuid(), phase, title: nt.title.trim() || script?.title || post?.caption.slice(0, 50) || `Untitled ${meta.noun}`,
      scriptId: nt.scriptId || undefined, postId: post?.id, ticks: {}, notes: {},
      values: post ? { reach: String(post.views ?? post.reach ?? ''), likes: String(post.likes ?? ''), shares: String(post.shares ?? ''), saves: String(post.saves ?? '') } : {},
      refs: phase === 'before-script' ? [] : undefined, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
    patch(d => ({ checkRuns: [r, ...d.checkRuns] }))
    setSelId(r.id); setNewOpen(false); setNt({ title: '', scriptId: '', postId: '' })
  }

  return (
    <div className="pf-page">
      <PageTop title={meta.title} sub={meta.sub}>
        <button className="cs-btn" onClick={() => setNewOpen(true)}>+ New {meta.noun}</button>
      </PageTop>
      <div className="pf-body">
        {runs.length === 0 ? (
          <div className="pf-card"><Empty title={`No ${meta.noun}s yet`} hint="Each one is a copy of your Notion checklist, tied to a script (or a live post) so progress is kept per video.">
            <button className="cs-btn mt-2" onClick={() => setNewOpen(true)}>Start the first one</button></Empty></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
            <div className="space-y-2">
              {runs.map(r => {
                const t = sections.reduce((a, s) => a + s.items.filter(i => r.ticks[i.id]).length, 0)
                return (
                  <button key={r.id} onClick={() => setSelId(r.id)} className="w-full text-left pf-card" style={{ padding: 12, borderColor: run?.id === r.id ? 'var(--pf-primary)' : undefined, boxShadow: run?.id === r.id ? '0 0 0 2px var(--primary-soft)' : undefined }}>
                    <p className="text-[13px] font-bold truncate" style={{ color: 'var(--pf-dark)' }}>{r.title}</p>
                    <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: '#EEF2F6' }}><div className="h-full" style={{ width: `${(t / total) * 100}%`, background: 'var(--pf-primary)' }} /></div>
                    <p className="text-[10.5px] mt-1" style={{ color: 'var(--muted)' }}>{t}/{total} · {new Date(r.updatedAt).toLocaleDateString()}{r.values.scenario ? ` · scenario ${r.values.scenario}` : ''}</p>
                  </button>
                )
              })}
            </div>

            {run && (
              <div className="space-y-4 min-w-0">
                <div className="pf-card flex items-center gap-3 flex-wrap">
                  <input className="pf-field font-bold" style={{ fontSize: 16, flex: 1, minWidth: 200 }} value={run.title} onChange={e => update(run.id, r => ({ ...r, title: e.target.value }))} />
                  <select className="cs-input" style={{ width: 220 }} value={run.scriptId ?? ''} onChange={e => update(run.id, r => ({ ...r, scriptId: e.target.value || undefined }))}>
                    <option value="">Linked script: none</option>{scripts.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                  <span className="chip">{done}/{total} done</span>
                  <button className="text-xs" style={{ color: 'var(--muted)' }} onClick={() => { if (confirm('Delete this checklist?')) { patch(d => ({ checkRuns: d.checkRuns.filter(x => x.id !== run.id) })); setSelId(null) } }}>Delete</button>
                </div>

                {phase === 'before-post' && <VideoAnalyzer onApply={t => update(run.id, r => ({ ...r, ticks: { ...r.ticks, ...t } }))} />}
                {phase === 'before-script' && <RefTable run={run} save={refs => update(run.id, r => ({ ...r, refs }))} />}
                {phase === 'after-post' && <Diagnosis run={run} set={vals => update(run.id, r => ({ ...r, values: { ...r.values, ...vals } }))} />}

                {sections.map(sec => (
                  <div key={sec.id} className="pf-card">
                    <h3 className="mb-2">{sec.title}</h3>
                    {sec.items.map(it => (
                      <div key={it.id}>
                        <label className="pf-check">
                          <input type="checkbox" checked={!!run.ticks[it.id]} onChange={e => update(run.id, r => ({ ...r, ticks: { ...r.ticks, [it.id]: e.target.checked } }))} />
                          <span><b className="text-[13px]" style={{ color: 'var(--pf-dark)' }}>{it.title}.</b> <span className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>{it.text}</span></span>
                        </label>
                        <input className="pf-field ml-9" style={{ width: 'calc(100% - 36px)', fontSize: 12 }} placeholder="Note…" value={run.notes[it.id] ?? ''}
                          onChange={e => update(run.id, r => ({ ...r, notes: { ...r.notes, [it.id]: e.target.value } }))} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title={`New ${meta.noun}`}>
        <Field label="Title"><input autoFocus className="cs-input" value={nt.title} onChange={e => setNt({ ...nt, title: e.target.value })} placeholder="Defaults to the script / post name" /></Field>
        <Field label="Linked script">
          <select className="cs-input" value={nt.scriptId} onChange={e => setNt({ ...nt, scriptId: e.target.value })}>
            <option value="">— none —</option>{scripts.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </Field>
        {phase === 'after-post' && (
          <Field label="Pull numbers from a fetched post">
            <select className="cs-input" value={nt.postId} onChange={e => setNt({ ...nt, postId: e.target.value })}>
              <option value="">— enter manually —</option>
              {posts.slice(0, 40).map(p => <option key={`${p.platform}|${p.id}`} value={`${p.platform}|${p.id}`}>{p.platform} · {p.postedAt.slice(0, 10)} · {p.caption.slice(0, 50) || p.url}</option>)}
            </select>
          </Field>
        )}
        <button className="cs-btn w-full" onClick={create}>Create</button>
      </Modal>
    </div>
  )
}
