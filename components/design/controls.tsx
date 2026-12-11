'use client'
import { useRef, useState } from 'react'
import { useDesign } from '@/lib/design'

export const FONTS: [string, string][] = [
  ['Default (Outfit)', ''], ['Inter', "'Inter', sans-serif"], ['Poppins', "'Poppins', sans-serif"], ['Montserrat', "'Montserrat', sans-serif"],
  ['Raleway', "'Raleway', sans-serif"], ['Nunito', "'Nunito', sans-serif"], ['Work Sans', "'Work Sans', sans-serif"], ['Roboto', "'Roboto', sans-serif"],
  ['Open Sans', "'Open Sans', sans-serif"], ['Lato', "'Lato', sans-serif"], ['Playfair Display', "'Playfair Display', serif"], ['Lora', "'Lora', serif"],
  ['Merriweather', "'Merriweather', serif"], ['PT Serif', "'PT Serif', serif"], ['Oswald', "'Oswald', sans-serif"], ['Bebas Neue', "'Bebas Neue', sans-serif"],
  ['Pacifico (script)', "'Pacifico', cursive"], ['Dancing Script', "'Dancing Script', cursive"], ['Caveat (hand)', "'Caveat', cursive"], ['JetBrains Mono', "'JetBrains Mono', monospace"],
]

export function toHex(c: string): string {
  const m = c.match(/rgba?\(([^)]+)\)/)
  if (!m) return /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000'
  const [r, g, b] = m[1].split(',').map(x => parseInt(x))
  return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, x || 0)).toString(16).padStart(2, '0')).join('')
}
export const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }
export const darken = (hex: string, k = 0.14) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.round(v * (1 - k)).toString(16).padStart(2, '0'); return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}` }

export function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="ds-row"><span className="ds-lab">{label}{hint && <i>{hint}</i>}</span><span className="ds-ctl">{children}</span></label>
}
export function Slider({ value, min, max, step = 1, onChange, unit = '' }: { value: number; min: number; max: number; step?: number; onChange: (n: number) => void; unit?: string }) {
  return <span className="ds-slider"><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} /><b>{Math.round(value * 100) / 100}{unit}</b></span>
}
export function Color({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  return <span className="ds-color"><input type="color" value={toHex(value)} onChange={e => onChange(e.target.value)} /><code>{toHex(value)}</code></span>
}
export function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return <select className="ds-in" value={value} onChange={e => onChange(e.target.value)}>{options.map(([l, v]) => <option key={l} value={v}>{l}</option>)}</select>
}

/** Pick or drop an image file; uploads it and returns its public URL. */
export function ImagePick({ onUrl, label = 'Upload or drop an image' }: { onUrl: (url: string) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  async function up(f?: File | null) {
    if (!f) return
    setBusy(true); setErr('')
    try {
      const fd = new FormData(); fd.append('file', f)
      const r = await fetch('/api/admin/upload', { method: 'POST', body: fd })
      const j = await r.json()
      if (!r.ok || !j.url) setErr(j.error || 'Upload failed'); else onUrl(j.url)
    } catch { setErr('Upload failed') }
    setBusy(false)
  }
  return (
    <span className={`ds-drop ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); up(e.dataTransfer.files?.[0]) }}>
      <button type="button" className="ds-btn" onClick={() => ref.current?.click()} disabled={busy}>{busy ? 'Uploading…' : label}</button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={e => { up(e.target.files?.[0]); e.target.value = '' }} />
      {err && <em className="ds-err">{err}</em>}
    </span>
  )
}

const V = (d: Record<string, string>, k: string, def: string) => d[k] ?? def
const num = (s: string, def: number) => { const n = parseFloat(s); return isNaN(n) ? def : n }

/** Site-wide controls: colours, glass, fonts, sizes, banners, background. */
export function GlobalControls() {
  const design = useDesign(s => s.design)
  const patch = useDesign(s => s.patch)
  const v = design.vars
  const setVars = (p: Record<string, string>) => patch(d => { Object.entries(p).forEach(([k, val]) => { if (val === '') delete d.vars[k]; else d.vars[k] = val }); return d })
  const alpha = num((v['--card'] ?? 'rgba(255,255,255,.62)').split(',')[3] ?? '.62', 0.62)
  const accent = V(v, '--primary', '#2F7C8E')
  return (
    <div className="ds-sec">
      <h4>Colours</h4>
      <Row label="Accent (buttons, links)"><Color value={accent} onChange={h => setVars({ '--primary': h, '--accent': h, '--primary-hover': darken(h), '--primary-soft': rgba(h, 0.14) })} /></Row>
      <Row label="Text colour"><Color value={V(v, '--text', '#0B2530')} onChange={h => setVars({ '--text': h, '--text-2': h, '--muted': h, '--faint': h })} /></Row>
      <Row label="Background top"><Color value={V(v, '--bg-a', '#A9BEC6')} onChange={h => setVars({ '--bg-a': h })} /></Row>
      <Row label="Background middle"><Color value={V(v, '--bg-b', '#8FA9B3')} onChange={h => setVars({ '--bg-b': h })} /></Row>
      <Row label="Background bottom"><Color value={V(v, '--bg-c', '#7690A0')} onChange={h => setVars({ '--bg-c': h })} /></Row>
      <Row label="Background photo"><span className="ds-inline"><ImagePick label="Upload photo" onUrl={u => setVars({ '--bg-image': `url(${u})` })} />{v['--bg-image'] && <button className="ds-btn ghost" onClick={() => setVars({ '--bg-image': '' })}>Remove</button>}</span></Row>

      <h4>Cards &amp; glass</h4>
      <Row label="Card opacity"><Slider value={alpha} min={0.1} max={1} step={0.02} onChange={n => setVars({ '--card': `rgba(255,255,255,${n})`, '--bg-soft': `rgba(255,255,255,${Math.max(0.1, n - 0.27)})` })} /></Row>
      <Row label="Glass blur"><Slider value={num(V(v, '--card-blur', '20'), 20)} min={0} max={50} onChange={n => setVars({ '--card-blur': String(n) })} unit="px" /></Row>
      <Row label="Corner radius"><Slider value={num(V(v, '--card-r', '24'), 24)} min={0} max={48} onChange={n => setVars({ '--card-r': `${n}px` })} unit="px" /></Row>

      <h4>Type</h4>
      <Row label="Headline font"><Select value={V(v, '--font-head', '')} onChange={x => setVars({ '--font-head': x })} options={FONTS} /></Row>
      <Row label="Body font"><Select value={V(v, '--font-body', '')} onChange={x => setVars({ '--font-body': x })} options={FONTS} /></Row>
      <Row label="Headline weight"><Slider value={num(V(v, '--head-w', '500'), 500)} min={300} max={800} step={100} onChange={n => setVars({ '--head-w': String(n) })} /></Row>
      <Row label="Interface size" hint="scales everything"><Slider value={num(V(v, '--ui-zoom', '1'), 1)} min={0.8} max={1.3} step={0.02} onChange={n => setVars({ '--ui-zoom': String(n) })} unit="×" /></Row>

      <h4>Photo banners</h4>
      <Row label="Banner height"><Slider value={num(V(v, '--banner-h', '176'), 176)} min={0} max={320} step={4} onChange={n => setVars({ '--banner-h': `${n}px` })} unit="px" /></Row>
      <Row label="Banner shade" hint="0 = no dark overlay"><Slider value={num(V(v, '--banner-shade', '1'), 1)} min={0} max={1} step={0.05} onChange={n => setVars({ '--banner-shade': String(n) })} /></Row>
      <Row label="Photo colour"><Slider value={num(V(v, '--photo-sat', '1'), 1)} min={0} max={2} step={0.05} onChange={n => setVars({ '--photo-sat': String(n) })} unit="×" /></Row>
      <Row label="Photo brightness"><Slider value={num(V(v, '--photo-bri', '1'), 1)} min={0.4} max={1.6} step={0.05} onChange={n => setVars({ '--photo-bri': String(n) })} unit="×" /></Row>
    </div>
  )
}
