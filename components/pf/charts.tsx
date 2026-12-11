'use client'
import { fmtNum } from '@/lib/dates'

export function LineChart({ data, color = 'var(--pf-primary)', height = 180 }: { data: { date: string; value: number }[]; color?: string; height?: number }) {
  if (data.length < 2) {
    return <div className="flex items-center justify-center text-xs" style={{ height, color: 'var(--muted)' }}>
      {data.length === 1 ? `Only one snapshot so far (${fmtNum(data[0].value)}) — the line appears after the next sync.` : 'No follower history yet.'}
    </div>
  }
  const W = 640, H = height, P = { l: 44, r: 12, t: 12, b: 24 }
  const vals = data.map(d => d.value)
  let min = Math.min(...vals), max = Math.max(...vals)
  if (min === max) { min -= 1; max += 1 }
  const pad = (max - min) * 0.1; min -= pad; max += pad
  const x = (i: number) => P.l + (i / (data.length - 1)) * (W - P.l - P.r)
  const y = (v: number) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
  const area = `${path} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`
  const ticks = [0, 0.5, 1].map(t => min + (max - min) * t)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#E6EAF0" strokeDasharray="3 4" />
          <text x={P.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="var(--muted)">{fmtNum(Math.round(t))}</text>
        </g>
      ))}
      <path d={area} fill={color} opacity=".1" />
      <path d={path} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
      {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.value)} r="2.6" fill={color}><title>{d.date}: {d.value.toLocaleString()}</title></circle>)}
      <text x={P.l} y={H - 6} fontSize="10" fill="var(--muted)">{data[0].date}</text>
      <text x={W - P.r} y={H - 6} fontSize="10" fill="var(--muted)" textAnchor="end">{data[data.length - 1].date}</text>
    </svg>
  )
}

export function HBars({ rows, color = 'var(--pf-primary)' }: { rows: { label: string; value: number; note?: string }[]; color?: string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  if (!rows.length) return <p className="text-xs py-4" style={{ color: 'var(--muted)' }}>Nothing to show yet.</p>
  return (
    <div className="space-y-2.5">
      {rows.map(r => (
        <div key={r.label}>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold capitalize" style={{ color: 'var(--text-2)' }}>{r.label}</span>
            <span style={{ color: 'var(--muted)' }}>{r.note ?? fmtNum(r.value)}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: '#EEF2F6' }}>
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  )
}
