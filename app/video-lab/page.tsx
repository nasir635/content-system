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
type Row = { name: string; state: 'wait' | 'work' | 'done' | 'error'; msg?: string; a?: Analysis; notes: string; file: File }

// Sample ~12 frames in the browser. The video file never leaves the device.
async function sample(file: File, n = 12): Promise<{ frames: { t: number; data: string }[]; duration: number }> {
  const url = URL.createObjectURL(file)
  const v = document.createElement('video')
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
  await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('This video format cannot be read on this device')) })
  const dur = Math.min(v.duration || 30, 120)
  const w = 480, h = Math.round(w * ((v.videoHeight || 16) / (v.videoWidth || 9)))
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  const frames: { t: number; data: string }[] = []
  for (let i = 0; i < n; i++) {
    const t = Math.min(dur - 0.1, (dur * i) / (n - 1) + (i === 0 ? 0.3 : 0))
    await new Promise<void>(r => { v.onseeked = () => r(); v.currentTime = t })
    ctx.drawImage(v, 0, 0, w, h)
    frames.push({ t, data: c.toDataURL('image/jpeg', 0.6).split(',')[1] })
  }
  URL.revokeObjectURL(url)
  return { frames, duration: dur }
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
    setBusy(true); setStrategy(null)
    const done: Analysis[] = []
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      setRows(r => r.map((x, k) => k === i ? { ...x, state: 'work', msg: 'Reading frames…' } : x))
      try {
        const { frames, duration } = await sample(row.file)
        setRows(r => r.map((x, k) => k === i ? { ...x, msg: 'Analysing…' } : x))
        const j = await post({ mode: 'video', name: row.name, duration, frames, notes: row.notes })
        done.push(j.result)
        setRows(r => r.map((x, k) => k === i ? { ...x, state: 'done', a: j.result, msg: undefined } : x))
      } catch (e) {
        setRows(r => r.map((x, k) => k === i ? { ...x, state: 'error', msg: (e as Error).message } : x))
        if (/Gemini key/.test((e as Error).message)) break
      }
    }
    if (done.length) {
      try { const j = await post({ mode: 'strategy', analyses: done }); setStrategy(j.result); await loadFeed(); toast('Strategy saved to Research') }
      catch (e) { toast((e as Error).message, 'error') }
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
          <p className="text-[12.5px] mb-3" style={{ color: 'var(--text-2)' }}>Videos stay on your phone. Only a dozen small still frames are sent for analysis, and nothing but the written breakdown is saved. Add a caption or transcript for better results, since audio is not analysed.</p>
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
            <p className="text-[11.5px] mt-3" style={{ color: 'var(--muted)' }}>Saved to Research so you can turn any script into a draft.</p>
          </div>
        )}
      </div>
    </div>
  )
}
