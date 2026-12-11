'use client'
import { useState } from 'react'
import { MONTHS, WEEKDAYS, daysInMonth, todayKey, ymd } from '@/lib/dates'

export function useMonth() {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const shift = (n: number) => setYm(v => { const d = new Date(v.y, v.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  return { ...ym, shift, label: `${MONTHS[ym.m]} ${ym.y}`, reset: () => setYm({ y: now.getFullYear(), m: now.getMonth() }) }
}

export function MonthNav({ label, shift, reset }: { label: string; shift: (n: number) => void; reset: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <button className="pf-pill" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
      <span className="font-bold text-sm px-2 min-w-[130px] text-center" style={{ color: 'var(--text)' }}>{label}</span>
      <button className="pf-pill" onClick={() => shift(1)} aria-label="Next month">›</button>
      <button className="pf-pill" onClick={reset}>Today</button>
    </div>
  )
}

/** Monday-first month grid. `render` draws the inside of each day cell. */
export function MonthGrid({ y, m, render }: { y: number; m: number; render: (key: string, day: number, weekday: number) => React.ReactNode }) {
  const first = (new Date(y, m, 1).getDay() + 6) % 7   // Monday = 0
  const n = daysInMonth(y, m)
  const today = todayKey()
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  const order = [1, 2, 3, 4, 5, 6, 0]
  return (
    <div>
      <div className="pf-grid7 pf-gridhead mb-2">
        {order.map(w => <div key={w} className="pf-label text-center">{WEEKDAYS[w]}</div>)}
      </div>
      <div className="pf-grid7">
        {cells.map((d, i) => {
          if (d === null) return <div key={i} className="pf-day is-off" style={{ minHeight: 0, border: 'none', background: 'transparent' }} />
          const key = ymd(y, m, d)
          const wd = new Date(y, m, d).getDay()
          return (
            <div key={i} className={`pf-day ${key === today ? 'is-today' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-extrabold" style={{ color: key === today ? 'var(--pf-primary)' : 'var(--text-2)' }}>{d}</span>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>{WEEKDAYS[wd]}</span>
              </div>
              {render(key, d, wd)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
