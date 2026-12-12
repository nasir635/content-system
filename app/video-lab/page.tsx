'use client'
import { useRef, useState } from 'react'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { useMerged } from '@/lib/analytics'
import { PageTop } from '@/components/pf/ui'
import { toast } from '@/lib/toast'
import { useSession } from '@/lib/session'

interface Analysis { hook: string; structure: string[]; pacing: string; onScreenText: string[]; whyItWorks: string; steal: string[] }
interface Strategy { patterns: string[]; strategy: string; scripts: { title: string; beats: string[] }[] }
interface Metrics { duration: number; cutsFirst6: number; changesRest: number; avgShot: number; brightness: number; motion: number }
type Row = { name: string; state: 'wait' | 'work' | 'done' | 'error'; msg?: string; a?: Analysis; m?: Metrics; ai?: boolean; notes: string; file: File }

const CUT = 28 // mean absolute grey-level change (0-255) between samples that counts as a visual cut

// Sample the video in the browser. The file never leaves the device. Dense in the first 6s (the hook),
// sparse after. Returns small JPEG frames for AI (if configured) plus measured pacing numbers (no AI needed).
async function sample(file: File): Promise<{ frames: { t: number; data: string }[]; m: Metrics }> {
  const url = URL.createObjectURL(file)
  const v = document.createElement('video')
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
  await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('This video format cannot be read on this device')) })
  const dur = Math.min(v.duration || 30, 120)
  const w = 480, h = Math.round(w * ((v.videoHeight || 16) / (v.videoWidth || 9)))
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const sc = document.createElement('canvas'); sc.width = 32; sc.height = 56
  const sctx = sc.getContext('2d', { willReadFrequently: true })!
  const early = Math.min(6, dur)
  const ts: number[] = []
  for (let t = 0.2; t <= early; t += 0.5) ts.push(t)
  const rest = 11
  for (let i = 1; i <= rest && dur > early + 1; i++) ts.push(early + ((dur - 0.2 - early) * i) / rest)
  const grey: number[][] = []
  const frames: { t: number; data: string }[] = []
  const keep = new Set(ts.map((_, i) => i).filter(i => i % Math.max(1, Math.round(ts.length / 12)) === 0).slice(0, 12))
  for (let i = 0; i < ts.length; i++) {
    await new Promise<void>(r => { v.onseeked = () => r(); v.currentTime = Math.min(dur - 0.05, ts[i]) })
    sctx.drawImage(v, 0, 0, 32, 56)
    const px = sctx.getImageData(0, 0, 32, 56).data
    const g: number[] = []; for (let k = 0; k < px.length; k += 4) g.push(px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11)
    grey.push(g)
    if (keep.has(i)) { ctx.drawImage(v, 0, 0, w, h); frames.push({ t: ts[i], data: c.toDataURL('image/jpeg', 0.6).split(',')[1] }) }
  }
  URL.revokeObjectURL(url)
  const diff = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length
  const nEarly = ts.filter(t => t <= early).length
  let cutsFirst6 = 0, changesRest = 0, motion = 0
  for (let i = 1; i < grey.length; i++) {
    const d = diff(grey[i - 1], grey[i]); motion += d
    if (d > CUT) { if (i < nEarly) cutsFirst6++; else changesRest++ }
  }
  const brightness = grey.reduce((s, g) => s + g.reduce((a, b) => a + b, 0) / g.length, 0) / grey.length
  const cuts = cutsFirst6 + changesRest
  return { frames, m: { duration: dur, cutsFirst6, changesRest, avgShot: dur / (cuts + 1), brightness, motion: motion / Math.max(1, grey.length - 1) } }
}

// What the numbers say, in plain words. Measured only: no claims about why a video performs.
function localAnalysis(m: Metrics): Analysis {
  const fastOpen = m.cutsFirst6 >= 3, medOpen = m.cutsFirst6 >= 1
  const pace = m.avgShot < 2 ? 'fast' : m.avgShot < 4 ? 'medium' : 'slow'
  return {
    hook: `${m.cutsFirst6} visual change${m.cutsFirst6 === 1 ? '' : 's'} in the first 6 seconds: a ${fastOpen ? 'fast, high-energy' : medOpen ? 'moderate' : 'steady, single-shot'} opening.`,
    structure: [`0–3s opening (${fastOpen ? 'quick cuts' : medOpen ? 'one cut' : 'holds one shot'})`, `Middle (${m.changesRest} further scene change${m.changesRest === 1 ? '' : 's'} seen, minimum)`, `Ends at ${m.duration.toFixed(0)}s`],
    pacing: `${m.duration.toFixed(0)}s long, average shot about ${m.avgShot.toFixed(1)}s (${pace} pacing), ${m.motion > 18 ? 'lots of movement' : m.motion > 9 ? 'moderate movement' : 'calm movement'}, ${m.brightness > 150 ? 'bright' : m.brightness > 90 ? 'balanced' : 'dark'} look.`,
    onScreenText: [], whyItWorks: 'Measured pacing only. For the “why”, use the Claude pack below.',
    steal: [fastOpen ? 'Open with 3+ visual changes in 6s' : medOpen ? 'Change the picture within the first 2–3s' : 'Hold one strong shot, hook with the line itself',
      pace === 'fast' ? 'Keep shots under 2s' : `Aim for ~${m.avgShot.toFixed(1)}s per shot like this one`],
  }
}

function localStrategy(rows: Row[], profile: string): Strategy {
  const ms = rows.filter(r => r.m).map(r => r.m!)
  const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0
  const shot = med(ms.map(x => x.avgShot)), dur = med(ms.map(x => x.duration))
  const fast = ms.filter(x => x.cutsFirst6 >= 3).length
  return {
    patterns: [`Typical length ${dur.toFixed(0)}s`, `Typical shot length ${shot.toFixed(1)}s`, `${fast} of ${ms.length} open with 3+ visual changes in 6s`],
    strategy: `Match these numbers on your next posts: keep videos near ${dur.toFixed(0)}s, change the picture about every ${shot.toFixed(1)}s, and ${fast >= ms.length / 2 ? 'open with fast cuts' : 'open with a single strong shot and a clear line'}. Post one test per day for ${profile} this week, then compare views against your average. For the reasons behind the pacing, paste the Claude pack into Claude.`,
    scripts: [],
  }
}

function claudePack(rows: Row[], name: string, tagline: string, cats: string[]) {
  const lines = rows.filter(r => r.m).map((r, i) => `Video ${i + 1} (${r.name}): ${localAnalysis(r.m!).pacing} Hook: ${localAnalysis(r.m!).hook}${r.notes ? ` Caption/transcript: ${r.notes}` : ''}`)
  return `I collected the top-performing short videos in my niche and measured them. Profile: ${name} (${tagline}); categories: ${cats.join(', ')}.\n\n${lines.join('\n')}\n\nExplain what these winners share, give a 7-day posting plan, and write 3 original scripts (4-6 beats each) for my profile. Do not copy the videos.`
}

const searchLinks = (k: string) => [
  ['Instagram', `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(k)}`],
  ['TikTok', `https://www.tiktok.com/search?q=${encodeURIComponent(k)}`],
  ['YouTube Shorts', `https://www.youtube.com/results?search_query=${encodeURIComponent(k + ' shorts')}&sp=CAMSBBABGAI%253D`],
] as const

export default function VideoLab() {
  const guest = useSession(s => s.role === 'guest')
  const profileId = useStore(s => s.profileId)!
  const p = getProfile(profileId)!
  const loadFeed = useStore(s => s.loadFeed)
  const { research } = useMerged()
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [strategy, setStrategy] = useState<Strategy | null>(null)
  const [saved, setSaved] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const trendWords = research.filter(r => r.id.startsWith('trend-')).slice(0, 4).map(r => r.title.replace(/^Trending in \w+: /, ''))
  const keywords = [...p.research.slice(0, 4), ...trendWords]

  function pick(files: FileList | null) {
    if (!files) return
    const add = [...files].filter(f => f.type.startsWith('video/')).slice(0, 5 - rows.length)
    setRows(r => [...r, ...add.map(file => ({ name: file.name, state: 'wait' as const, notes: '', file }))].slice(0, 5)); setStrategy(null)
  }

  async function post(body: unknown) {
    const res = await fetch(`/api/video?profile=${profileId}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const j = await res.json()
    if (!res.ok) throw new Error(j.error || 'Failed')
    return j
  }

  async function run() {
    setBusy(true); setStrategy(null); setSaved(false)
    const done: Analysis[] = []
    let useAi = true
    const local: Row[] = []
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      setRows(r => r.map((x, k) => k === i ? { ...x, state: 'work', msg: 'Reading frames…' } : x))
      try {
        const { frames, m } = await sample(row.file)
        let a: Analysis = localAnalysis(m), viaAi = false
        if (useAi) {
          setRows(r => r.map((x, k) => k === i ? { ...x, msg: 'Analysing…' } : x))
          try { const j = await post({ mode: 'video', name: row.name, duration: m.duration, frames, notes: row.notes }); a = j.result; viaAi = true }
          catch (e) { if (/No AI provider/.test((e as Error).message)) useAi = false; else throw e }
        }
        done.push(a); local.push({ ...row, m })
        setRows(r => r.map((x, k) => k === i ? { ...x, state: 'done', a, m, ai: viaAi, msg: undefined } : x))
      } catch (e) { setRows(r => r.map((x, k) => k === i ? { ...x, state: 'error', msg: (e as Error).message } : x)) }
    }
    if (done.length) {
      try {
        if (useAi) { const j = await post({ mode: 'strategy', analyses: done }); setStrategy(j.result) }
        else {
          const st = localStrategy(local, p.name); setStrategy(st)
          await post({ mode: 'save', items: [
            ...local.map((r, i) => ({ type: 'viral', title: `Pacing: ${r.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 70)}`, body: `${done[i].hook}\n\n${done[i].pacing}\n\nTry: ${done[i].steal.join(' · ')}` })),
            { type: 'arc', title: `Pacing targets from ${local.length} top videos`, body: `${st.patterns.map(x => `• ${x}`).join('\n')}\n\n${st.strategy}` }] })
        }
        await loadFeed(); setSaved(true); toast('Saved to Research')
      } catch (e) { toast((e as Error).message, 'error') }
    }
    setBusy(false)
  }

  return (
    <div className="pf-page">
      <PageTop title="Video lab" sub="Collect the week's top videos, get the breakdown and a plan" />
      <div className="pf-body space-y-4">
        <div className="pf-card">
          <h3 className="text-[15px] mb-1">1. Today's keywords</h3>
          <p className="text-[12.5px] mb-3" style={{ color: 'var(--text-2)' }}>Search each one, sort by top or recent, and download the best performer. Pick your top 5 across all keywords.</p>
          <div className="space-y-2">
            {keywords.map(k => (
              <div key={k} className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold mr-1">{k}</span>
                {searchLinks(k).map(([n, u]) => <a key={n} className="pf-pill" href={u} target="_blank" rel="noreferrer">{n} ↗</a>)}
              </div>
            ))}
          </div>
        </div>

        <div className="pf-card">
          <h3 className="text-[15px] mb-1">2. Add your top 5 videos</h3>
          <p className="text-[12.5px] mb-3" style={{ color: 'var(--text-2)' }}>Videos stay on your phone. Pacing, cuts and the opening are measured right on the device, with no account or key needed. If an AI provider is set up on the server, a dozen small still frames are also sent for a deeper breakdown. Add a caption or transcript, since audio is not analysed.</p>
          <input ref={input} type="file" accept="video/*" multiple hidden onChange={e => { pick(e.target.files); e.target.value = '' }} />
          {guest ? <a className="cs-btn" href="/locked?f=%2Fvideo-lab">🔒 Members only</a> : <button className="cs-btn-outline" disabled={rows.length >= 5 || busy} onClick={() => input.current?.click()}>+ Choose videos ({rows.length}/5)</button>}
          <div className="mt-3 space-y-3">
            {rows.map((r, i) => (
              <div key={i} className="pf-card" style={{ padding: 12 }}>
                <div className="flex items-center gap-2 text-[13px]">
                  <b className="truncate">{r.name}</b><span className="flex-1" />
                  <span className="chip">{r.state === 'wait' ? 'ready' : r.state === 'work' ? r.msg : r.state === 'done' ? 'done' : 'failed'}</span>
                  {!busy && r.state !== 'work' && <button className="pf-pill" onClick={() => setRows(x => x.filter((_, k) => k !== i))}>✕</button>}
                </div>
                {r.state !== 'done' && <textarea className="cs-input mt-2" rows={2} placeholder="Optional: caption or what is said in the video" value={r.notes} onChange={e => setRows(x => x.map((y, k) => k === i ? { ...y, notes: e.target.value } : y))} />}
                {r.state === 'error' && <p className="text-[12px] mt-2" style={{ color: '#b3412b' }}>{r.msg}</p>}
                {r.a && (
                  <div className="text-[13px] mt-2 space-y-1" style={{ color: 'var(--text-2)' }}>
                    <p><b>Hook:</b> {r.a.hook}</p><p><b>Pacing:</b> {r.a.pacing}</p>
                    <p><b>Why it works:</b> {r.a.whyItWorks}</p><p><b>Steal:</b> {r.a.steal.join(' · ')}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
          {rows.length > 0 && <button className="cs-btn w-full mt-3" disabled={busy || rows.every(r => r.state === 'done')} onClick={run}>{busy ? 'Working…' : `Analyse ${rows.length} video${rows.length > 1 ? 's' : ''} and build strategy`}</button>}
        </div>

        {strategy && (
          <div className="pf-card">
            <h3 className="text-[15px] mb-2">3. Your strategy</h3>
            <ul className="text-[13px] mb-3" style={{ color: 'var(--text-2)' }}>{strategy.patterns.map((x, i) => <li key={i}>• {x}</li>)}</ul>
            <p className="text-[13px] whitespace-pre-wrap">{strategy.strategy}</p>
            {strategy.scripts.map((s, i) => (
              <div key={i} className="mt-3"><b className="text-[13px]">{s.title}</b>
                <ol className="text-[13px]" style={{ color: 'var(--text-2)' }}>{s.beats.map((x, k) => <li key={k}>{k + 1}. {x}</li>)}</ol></div>
            ))}
            <p className="text-[11.5px] mt-3" style={{ color: 'var(--muted)' }}>{saved ? 'Saved to Research.' : 'Could not save to Research, try again.'}</p>
            {!rows.some(r => r.ai) && (
              <div className="mt-3">
                <button className="cs-btn-outline" onClick={() => { navigator.clipboard.writeText(claudePack(rows, p.name, p.tagline, p.categories)); toast('Copied. Paste it into Claude, then save the reply with Research > Add idea.') }}>Copy pack for Claude (deeper “why” and scripts)</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
