'use client'
import { useEffect, useState } from 'react'
import { PROFILES, surfaceOf, luminance, type ProfileDef } from '@/lib/profiles'
import { themeVars } from '@/lib/theme'

const TABS = ['Strategy', 'Calendar', 'Research', 'Checks'] as const
type Tab = (typeof TABS)[number]
const NAV = ['Strategy Dashboard', 'Daily Research', 'Goals Calendar', 'Shooting', 'Posting Calendar', 'Scripts', 'Moodboard', 'Before Posting']
const NAV_ON: Record<Tab, number> = { Strategy: 0, Calendar: 2, Research: 1, Checks: 7 }

export const useProfileVars = (p: ProfileDef) => themeVars(p) as React.CSSProperties

function Strategy({ p }: { p: ProfileDef }) {
  const bg = surfaceOf(p), fg = luminance(bg) < 150 ? '#fff' : p.palette.dark
  const pts = [22, 26, 24, 31, 29, 36, 34, 41, 39, 47, 52, 50, 58, 64]
  const path = pts.map((y, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * 300},${80 - y}`).join(' ')
  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[3px] px-5 py-5" style={{ background: bg, color: fg }}>
        <p className="text-[9px] font-bold tracking-[.22em]" style={{ opacity: .7 }}>TODAY · SAMPLE</p>
        <p className="mt-1 text-[28px] leading-none font-bold" style={{ fontFamily: 'var(--font-display)' }}>{p.name}</p>
        <p className="text-[11px] mt-1.5" style={{ opacity: .8 }}>{p.tagline}</p>
        <div className="absolute right-0 top-0 bottom-0 flex" aria-hidden>
          {[[p.palette.light, 34], [p.palette.accent1, 18], [p.palette.accent2, 10], [p.palette.dark, 8]].map(([c, w], i) => <span key={i} style={{ background: c as string, width: w as number }} />)}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[['Followers', '12.4k'], ['Net · 30d', '+842'], ['Reach', '96k'], ['Eng. rate', '5.8%']].map(([k, v]) => (
          <div key={k} className="px-2.5 py-2" style={{ background: 'var(--card)', borderLeft: '3px solid var(--pf-dominant)' }}>
            <p className="text-[8px] font-bold tracking-wider" style={{ color: 'var(--muted)' }}>{k.toUpperCase()}</p>
            <p className="text-[17px] font-bold leading-tight" style={{ fontFamily: 'var(--font-display)' }}>{v}</p>
          </div>
        ))}
      </div>
      <div className="p-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <p className="text-[9px] font-bold tracking-wider mb-1" style={{ color: 'var(--muted)' }}>FOLLOWERS · 30 DAYS</p>
        <svg viewBox="0 0 300 80" className="w-full h-[70px]" preserveAspectRatio="none">
          <path d={`${path} L300,80 L0,80 Z`} fill="var(--pf-dominant)" opacity=".12" />
          <path d={path} fill="none" stroke="var(--pf-dominant)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  )
}

function Calendar({ p }: { p: ProfileDef }) {
  const chips = [[2, 0], [3, 1], [5, 2], [8, 0], [10, 1], [11, 2], [14, 0], [16, 1], [19, 0], [21, 2], [22, 1], [26, 0]]
  const col = [p.palette.dominant === p.palette.light ? p.palette.dark : p.palette.dominant, p.palette.accent1, p.palette.accent2]
  return (
    <div>
      <p className="text-[9px] font-bold tracking-wider mb-2" style={{ color: 'var(--muted)' }}>POSTING CALENDAR · RESETTABLE EVERY MONTH</p>
      <div className="grid grid-cols-7 gap-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="text-[8px] font-bold text-center" style={{ color: 'var(--muted)' }}>{d}</span>)}
        {Array.from({ length: 28 }, (_, i) => {
          const c = chips.find(x => x[0] === i)
          return (
            <div key={i} className="h-[38px] p-1" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <span className="text-[8px]" style={{ color: 'var(--faint)' }}>{i + 1}</span>
              {c && <div className="mt-0.5 h-[10px] rounded-[2px]" style={{ background: col[c[1]] }} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Research({ p }: { p: ProfileDef }) {
  const items = [['Hook', '“I deleted my best reel. Here’s why.”', '1.2M views'], ['Script', '24s “mistake I made” — breakdown + source video', '640k views'], ['Arc', 'Want → obstacle → small win, in 30 seconds', '']]
  return (
    <div className="space-y-2">
      {items.map(([t, b, s], i) => (
        <div key={i} className="px-3 py-2.5" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderLeft: '4px solid var(--pf-dominant)' }}>
          <div className="flex items-center gap-2"><span className="text-[8px] font-bold tracking-wider px-1.5 py-0.5" style={{ background: 'var(--primary-soft)', color: 'var(--pf-dominant)' }}>{t.toUpperCase()}</span>
            {s && <span className="text-[9px] font-bold" style={{ color: 'var(--pf-dominant)' }}>{s}</span>}</div>
          <p className="text-[13px] mt-1 leading-snug" style={{ fontFamily: 'var(--font-display)' }}>{b}</p>
        </div>
      ))}
      <p className="text-[10px]" style={{ color: 'var(--muted)' }}>Every idea names its source video · Instagram first · {p.name}</p>
    </div>
  )
}

function Checks() {
  const rows = [['Hook lands in the first 2 seconds', true], ['Audio between −6 and −12 dB', true], ['No dead air at the start', true], ['Caption + cover chosen', false], ['Post time matches your template', false]] as const
  return (
    <div className="space-y-1.5">
      <p className="text-[9px] font-bold tracking-wider mb-1" style={{ color: 'var(--muted)' }}>BEFORE POSTING · VIDEO ANALYSER</p>
      {rows.map(([t, on]) => (
        <div key={t} className="flex items-center gap-2.5 px-3 py-2" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <span className="w-4 h-4 rounded-[3px] flex items-center justify-center text-[10px] text-white" style={{ background: on ? 'var(--pf-dominant)' : 'transparent', border: on ? 'none' : '1.5px solid var(--border-strong)' }}>{on ? '✓' : ''}</span>
          <span className="text-[12px]" style={{ textDecoration: on ? 'line-through' : 'none', color: on ? 'var(--muted)' : 'var(--text)' }}>{t}</span>
        </div>
      ))}
    </div>
  )
}

export function Showcase({ selected, onSelect, onInteract }: { selected: number; onSelect: (i: number) => void; onInteract: () => void }) {
  const [tab, setTab] = useState<Tab>('Strategy')
  const p = PROFILES[selected]
  const vars = useProfileVars(p)
  useEffect(() => { /* keep nav highlight in step with tab */ }, [tab])

  return (
    <div>
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {PROFILES.map((q, i) => {
          const on = i === selected
          return (
            <button key={q.id} onClick={() => { onInteract(); onSelect(i) }} className="text-left transition-transform"
              style={{ transform: on ? 'translateY(-3px)' : 'none', outline: on ? '2px solid var(--text)' : '1px solid var(--border-strong)', outlineOffset: 1, background: 'var(--card)' }}>
              <div className="flex h-7">
                <span style={{ flex: 6, background: q.palette.dominant }} /><span style={{ flex: 1.6, background: q.palette.light }} /><span style={{ flex: 1.6, background: q.palette.dark }} /><span style={{ flex: .7, background: q.palette.accent1 }} /><span style={{ flex: .7, background: q.palette.accent2 }} />
              </div>
              <div className="px-1.5 py-1.5 truncate text-[11px] font-bold" style={{ fontFamily: q.font }}>{q.name}</div>
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex gap-1.5">
        {TABS.map(t => <button key={t} onClick={() => { onInteract(); setTab(t) }} className="px-3.5 py-1.5 text-[12px] font-bold rounded-full"
          style={{ background: tab === t ? 'var(--text)' : 'transparent', color: tab === t ? 'var(--bg)' : 'var(--text-2)', border: '1px solid var(--border-strong)' }}>{t}</button>)}
      </div>

      {/* the "app" — scoped to the chosen profile's palette */}
      <div className="mt-3 flex overflow-hidden" style={{ ...vars, background: 'var(--bg)', backgroundImage: 'var(--grain)', color: 'var(--text)', border: '1px solid var(--border-strong)', boxShadow: '8px 8px 0 var(--border-strong)', minHeight: 360, transition: 'background-color .4s' }}>
        <div className="hidden sm:flex flex-col w-[150px] shrink-0 p-3" style={{ background: 'var(--side-bg)', color: 'var(--side-fg)' }}>
          <p className="text-[13px] font-bold truncate" style={{ fontFamily: 'var(--font-display)' }}>{p.name}</p>
          <div className="flex h-1 mt-2 mb-3 rounded-full overflow-hidden"><span style={{ flex: 6, background: p.palette.dominant }} /><span style={{ flex: 1.5, background: p.palette.light }} /><span style={{ flex: .5, background: p.palette.accent1 }} /><span style={{ flex: .5, background: p.palette.accent2 }} /></div>
          {NAV.map((n, i) => (
            <span key={n} className="text-[10px] px-2 py-1.5 rounded-md mb-0.5" style={{ background: NAV_ON[tab] === i ? 'var(--pf-dominant)' : 'transparent', color: NAV_ON[tab] === i ? '#fff' : 'var(--side-fg)', fontWeight: NAV_ON[tab] === i ? 700 : 500 }}>{n}</span>
          ))}
        </div>
        <div className="flex-1 p-4 min-w-0">
          {tab === 'Strategy' && <Strategy p={p} />}
          {tab === 'Calendar' && <Calendar p={p} />}
          {tab === 'Research' && <Research p={p} />}
          {tab === 'Checks' && <Checks />}
        </div>
      </div>
    </div>
  )
}
