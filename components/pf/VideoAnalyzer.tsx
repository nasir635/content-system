'use client'
import { useRef, useState } from 'react'

interface Result {
  name: string; sizeMB: number; duration: number; w: number; h: number
  aspectOk: boolean; resOk: boolean
  audio?: { loudPeak: number; avgActive: number; leadSilence: number; deadAir: number; clipping: boolean }
  visual?: { motion3s: number; brightness: number; contrast: number }
  note?: string
}
type Level = 'pass' | 'warn' | 'info'

const db = (x: number) => (x <= 0 ? -120 : 20 * Math.log10(x))

async function analyseAudio(file: File) {
  const buf = await file.arrayBuffer()
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new Ctx()
  try {
    const audio = await ctx.decodeAudioData(buf)
    const ch = audio.getChannelData(0), sr = audio.sampleRate
    const win = Math.floor(sr * 0.1)
    const levels: number[] = []
    let peak = 0
    for (let i = 0; i + win <= ch.length; i += win) {
      let s = 0
      for (let j = 0; j < win; j++) { const v = ch[i + j]; s += v * v; const a = Math.abs(v); if (a > peak) peak = a }
      levels.push(db(Math.sqrt(s / win)))
    }
    const active = levels.filter(l => l > -45)
    const sorted = [...active].sort((a, b) => a - b)
    const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : -120
    const avgActive = active.length ? active.reduce((a, b) => a + b, 0) / active.length : -120
    const firstActive = levels.findIndex(l => l > -45)
    // dead air: runs of >1.2s below -50 dB after the first sound
    let dead = 0, run = 0
    levels.slice(Math.max(firstActive, 0)).forEach(l => { if (l < -50) run++; else { if (run >= 12) dead++; run = 0 } })
    if (run >= 12) dead++
    return { loudPeak: p95, avgActive, leadSilence: Math.max(firstActive, 0) * 0.1, deadAir: dead, clipping: db(peak) > -0.5 }
  } finally { ctx.close() }
}

function seek(v: HTMLVideoElement, t: number) {
  return new Promise<void>(res => { const h = () => { v.removeEventListener('seeked', h); res() }; v.addEventListener('seeked', h); v.currentTime = Math.min(t, Math.max(0, v.duration - 0.05)) })
}

async function analyseVisual(v: HTMLVideoElement) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 112
  const g = c.getContext('2d', { willReadFrequently: true })!
  const grab = () => { g.drawImage(v, 0, 0, 64, 112); const d = g.getImageData(0, 0, 64, 112).data; const out = new Float32Array(64 * 112); for (let i = 0; i < out.length; i++) out[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; return out }
  let prev: Float32Array | null = null, motion = 0, n = 0
  for (const t of [0, 0.5, 1, 1.5, 2, 2.5, 3]) {
    if (t > v.duration) break
    await seek(v, t); const f = grab()
    if (prev) { let s = 0; for (let i = 0; i < f.length; i++) s += Math.abs(f[i] - prev[i]); motion += s / f.length; n++ }
    prev = f
  }
  // overall look: sample 8 points
  let bs = 0, cs = 0, k = 0
  for (let i = 0; i < 8; i++) {
    await seek(v, (v.duration * (i + 0.5)) / 8); const f = grab()
    const mean = f.reduce((a, b) => a + b, 0) / f.length
    const sd = Math.sqrt(f.reduce((a, b) => a + (b - mean) ** 2, 0) / f.length)
    bs += mean; cs += sd; k++
  }
  return { motion3s: n ? motion / n : 0, brightness: bs / k, contrast: cs / k }
}

export function VideoAnalyzer({ onApply }: { onApply?: (ticks: Record<string, boolean>) => void }) {
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<Result | null>(null)
  const [src, setSrc] = useState<string>('')
  const vref = useRef<HTMLVideoElement>(null)

  async function run(file: File) {
    setBusy(true); setRes(null)
    const url = URL.createObjectURL(file)
    setSrc(url)
    try {
      const v = vref.current!
      v.src = url
      await new Promise<void>((ok, bad) => { v.onloadedmetadata = () => ok(); v.onerror = () => bad(new Error('Cannot read this video in the browser')) })
      const w = v.videoWidth, h = v.videoHeight
      const r: Result = { name: file.name, sizeMB: file.size / 1048576, duration: v.duration, w, h, aspectOk: Math.abs(w / h - 9 / 16) < 0.03, resOk: Math.min(w, h) >= 1080 }
      if (file.size < 400 * 1048576) { try { r.audio = await analyseAudio(file) } catch { r.note = 'Audio could not be decoded here.' } } else r.note = 'File over 400 MB — audio analysis skipped.'
      try { r.visual = await analyseVisual(v) } catch { /* optional */ }
      setRes(r)
    } catch (e) { setRes({ name: file.name, sizeMB: file.size / 1048576, duration: 0, w: 0, h: 0, aspectOk: false, resOk: false, note: (e as Error).message }) }
    setBusy(false)
  }

  const rows: { label: string; value: string; level: Level; hint: string }[] = []
  if (res && res.duration) {
    rows.push({ label: 'Format', value: `${res.w}×${res.h} · ${res.duration.toFixed(1)}s`, level: res.aspectOk ? 'pass' : 'warn', hint: res.aspectOk ? '9:16 vertical — correct for Reels.' : 'Not 9:16. Reels crop non-vertical video and shrink your safe zone.' })
    rows.push({ label: 'Resolution', value: `${Math.min(res.w, res.h)}p short side`, level: res.resOk ? 'pass' : 'warn', hint: res.resOk ? 'Full-HD or better.' : 'Under 1080 wide — export at 1080×1920 to avoid recompression softness.' })
    if (res.audio) {
      const a = res.audio
      rows.push({ label: 'Dialogue level', value: `${a.loudPeak.toFixed(1)} dBFS (loud passages)`, level: a.loudPeak <= -6 && a.loudPeak >= -12 ? 'pass' : 'warn', hint: 'Target −6 to −12 dB for speech. ' + (a.loudPeak > -6 ? 'Too hot — risk of clipping on phone speakers.' : a.loudPeak < -12 ? 'Too quiet — raise the voice track.' : 'In range.') })
      rows.push({ label: 'Average active loudness', value: `${a.avgActive.toFixed(1)} dBFS`, level: 'info', hint: 'Mean level across everything that is not silence.' })
      rows.push({ label: 'Opening silence', value: `${a.leadSilence.toFixed(1)}s`, level: a.leadSilence < 0.4 ? 'pass' : 'warn', hint: a.leadSilence < 0.4 ? 'Sound lands immediately.' : 'Silence before the first sound — trim for a zero-fluff entry.' })
      rows.push({ label: 'Dead-air gaps (>1.2s)', value: String(a.deadAir), level: a.deadAir === 0 ? 'pass' : 'warn', hint: a.deadAir ? 'Check each gap is an intentional pause, not accidental dead air.' : 'No accidental dead air detected.' })
      if (a.clipping) rows.push({ label: 'Clipping', value: 'detected', level: 'warn', hint: 'Peaks touch 0 dBFS — lower the master.' })
    }
    if (res.visual) {
      const v = res.visual
      rows.push({ label: 'First-3s motion', value: v.motion3s.toFixed(1), level: v.motion3s > 6 ? 'pass' : 'warn', hint: v.motion3s > 6 ? 'Visible movement in the opening — likely to pass the mute test.' : 'Very static opening; add movement, a cut or an on-screen text hook.' })
      rows.push({ label: 'Brightness / contrast', value: `${v.brightness.toFixed(0)} / ${v.contrast.toFixed(0)}`, level: v.brightness < 55 || v.contrast < 28 ? 'warn' : 'pass', hint: v.brightness < 55 ? 'Footage reads dark.' : v.contrast < 28 ? 'Flat / low contrast look.' : 'Healthy exposure and contrast.' })
    }
  }
  const color: Record<Level, string> = { pass: '#1E8A4C', warn: '#C77700', info: 'var(--muted)' }

  function apply() {
    if (!res?.audio) return
    const t: Record<string, boolean> = {}
    if (res.audio.loudPeak <= -6 && res.audio.loudPeak >= -12) t.bp3a = true
    if (res.audio.leadSilence < 0.4) t.bp1b = true
    if (res.visual && res.visual.motion3s > 6) t.bp1a = true
    onApply?.(t)
  }

  return (
    <div className="pf-card">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div><h3>Video analyser</h3><p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Runs locally in your browser — the file is never uploaded.</p></div>
        <label className="cs-btn cursor-pointer">{busy ? 'Analysing…' : 'Choose video'}
          <input type="file" accept="video/*" hidden disabled={busy} onChange={e => { const f = e.target.files?.[0]; if (f) run(f); e.target.value = '' }} />
        </label>
      </div>
      <video ref={vref} src={src || undefined} muted playsInline preload="metadata" controls={!!src} className={src ? 'mt-3 rounded-lg' : 'hidden'} style={{ maxHeight: 280 }} />
      {res && (
        <div className="mt-3">
          <p className="text-xs mb-2" style={{ color: 'var(--text-2)' }}><b>{res.name}</b> · {res.sizeMB.toFixed(1)} MB {res.note && <span style={{ color: '#C77700' }}> · {res.note}</span>}</p>
          <table className="pf-table"><tbody>
            {rows.map(r => (
              <tr key={r.label}>
                <td style={{ width: 24, color: color[r.level], fontWeight: 800 }}>{r.level === 'pass' ? '✓' : r.level === 'warn' ? '!' : '•'}</td>
                <td className="font-semibold" style={{ width: 190 }}>{r.label}</td>
                <td style={{ width: 200 }}>{r.value}</td>
                <td style={{ color: 'var(--text-2)' }}>{r.hint}</td>
              </tr>
            ))}
          </tbody></table>
          <p className="text-[11px] mt-2" style={{ color: 'var(--muted)' }}>Heuristics only: it cannot judge music-vs-voice balance, safe zones or cover design — those stay as manual checks below.</p>
          {onApply && res.audio && <button className="cs-btn-outline mt-3" onClick={apply}>Tick the checks this analysis passed</button>}
        </div>
      )}
    </div>
  )
}
