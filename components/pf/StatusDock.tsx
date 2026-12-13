'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'
import { useMerged } from '@/lib/analytics'
import { getProfile, DEMO_ID } from '@/lib/profiles'
import { todayKey, addDays } from '@/lib/dates'
import type { Direction } from '@/lib/direction'
import { toast } from '@/lib/toast'

// Local calendar day of an ISO timestamp.
const localDay = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

type Row = { key: string; label: string; detail: string; state: 'done' | 'todo' | 'info'; href: string }

/** A transparent floating panel with today's status for the active profile. Open on every visit; close and reopen with the tab. */
export function StatusDock({ open, setOpen, onSummary }: { open: boolean; setOpen: (v: boolean) => void; onSummary: (s: { done: number; total: number } | null) => void }) {
  const profileId = useStore(s => s.profileId)
  const { scripts, shoots, postSlots, days, loaded } = useStore()
  const categories = useStore(s => s.categories)
  const { metrics, research } = useMerged()
  const role = useSession(s => s.role)
  const p = getProfile(profileId)
  const [dir, setDir] = useState<Direction | null>(null)
  const [dirOk, setDirOk] = useState(true)
  const today = todayKey()

  const loadDir = useCallback(async () => {
    if (!profileId || profileId === DEMO_ID || role === 'guest') { setDirOk(false); return }
    try {
      const r = await fetch(`/api/direction?profile=${profileId}`, { cache: 'no-store' })
      if (!r.ok) { setDirOk(false); return }
      setDir(await r.json()); setDirOk(true)
    } catch { setDirOk(false) }
  }, [profileId, role])
  useEffect(() => {
    setDir(null); loadDir()
    const t = setInterval(loadDir, 90_000)
    const f = () => loadDir()
    window.addEventListener('focus', f); window.addEventListener('cos-direction-updated', f)
    return () => { clearInterval(t); window.removeEventListener('focus', f); window.removeEventListener('cos-direction-updated', f) }
  }, [loadDir])

  // Research is built on the profile's categories and creative identity. When either changes (here or on another device),
  // refresh it right away so the whole feed follows the new direction.
  const ctxSig = useMemo(() => JSON.stringify([categories.map(c => [c.name, c.description, c.rules, c.shotTypes]), dir?.identity ? [dir.identity.statement, dir.identity.pillars, dir.identity.tone, dir.identity.look] : null]), [categories, dir])
  const settled = dir !== null || !dirOk
  useEffect(() => {
    if (!profileId || !loaded || !settled || profileId === DEMO_ID || role === 'guest') return
    const key = `cos-ctx-sig:${profileId}`
    let seen: string | null = null
    try { seen = localStorage.getItem(key) } catch { /* ignore */ }
    if (seen === null) { try { localStorage.setItem(key, ctxSig) } catch { /* ignore */ } return }
    if (seen === ctxSig) return
    const t = setTimeout(async () => {
      try {
        try { localStorage.setItem(key, ctxSig) } catch { /* ignore */ }
        toast('Categories or identity changed: refreshing research for them…')
        const r = await fetch(`/api/research?profile=${profileId}`, { method: 'POST' })
        if (r.ok) { await useStore.getState().loadFeed(); toast('Research refreshed for your updated categories') }
      } catch { /* the next scheduled run will catch up */ }
    }, 4000)
    return () => clearTimeout(t)
  }, [ctxSig, settled, profileId, loaded, role])

  const data = useMemo(() => {
    const rows: Row[] = []
    const todays = research.filter(r => r.date === today)
    const triaged = todays.filter(r => r.status !== 'new').length
    rows.push(todays.length
      ? { key: 'collected', label: 'Research collected', detail: `${todays.length} new item${todays.length === 1 ? '' : 's'} today`, state: 'done', href: '/research' }
      : { key: 'collected', label: 'Research collected', detail: 'nothing new yet today', state: 'info', href: '/research' })
    if (todays.length) rows.push({ key: 'reviewed', label: 'Research reviewed', detail: `${triaged} of ${todays.length} handled`, state: triaged > 0 ? 'done' : 'todo', href: '/research' })

    if (categories.length) {
      const names = categories.map(c => c.name)
      const covered = names.filter(n => todays.some(r => (r.category ?? '').toLowerCase() === n.toLowerCase()))
      const missing = names.filter(n => !covered.includes(n))
      rows.push({ key: 'coverage', label: 'Category coverage', detail: todays.length ? (missing.length ? `${covered.length} of ${names.length} · missing ${missing.slice(0, 2).join(', ')}${missing.length > 2 ? '…' : ''}` : `all ${names.length} categories covered`) : 'no research yet today', state: todays.length ? (missing.length ? 'todo' : 'done') : 'info', href: '/research' })
    }

    const wrote = scripts.filter(s => localDay(s.createdAt) === today || localDay(s.updatedAt) === today)
    const created = scripts.filter(s => localDay(s.createdAt) === today).length
    rows.push({ key: 'scripts', label: 'Script written', detail: wrote.length ? `${created} new, ${wrote.length - created} edited` : 'none today', state: wrote.length ? 'done' : 'todo', href: '/scripts' })

    if (dirOk) {
      const answered = !!dir?.today?.answeredAt && localDay(dir.today.answeredAt) === today
      const n = dir?.today?.questions?.length ?? 0
      const filled = answered ? Object.values(dir!.today!.answers).filter(v => v.trim()).length : 0
      rows.push({ key: 'creative', label: 'Creativity answers', detail: answered ? `${filled} of ${n || 10} answered` : 'not answered yet', state: answered ? 'done' : 'todo', href: '/direction' })
      if (dir?.analysis?.decision === 'pending') rows.push({ key: 'decide', label: 'Identity decision', detail: 'keep or switch to the new identity', state: 'todo', href: '/direction' })
    }

    const cell = days.find(d => d.date === today)
    if (cell && cell.tasks.length) rows.push({ key: 'goals', label: "Today's tasks", detail: `${cell.tasks.filter(t => t.done).length} of ${cell.tasks.length} done`, state: cell.tasks.every(t => t.done) ? 'done' : 'todo', href: '/calendar' })

    const wd = new Date().getDay()
    const shootToday = shoots.filter(s => s.date === today || (s.weekday === wd && !s.date))
    if (shootToday.length) rows.push({ key: 'shoots', label: 'Shooting', detail: `${shootToday.filter(s => s.status === 'shot').length} of ${shootToday.length} shot`, state: shootToday.every(s => s.status === 'shot') ? 'done' : 'todo', href: '/shooting' })

    const slotsToday = postSlots.filter(s => s.date === today)
    if (slotsToday.length) rows.push({ key: 'posts', label: 'Posting', detail: `${slotsToday.filter(s => s.status === 'posted').length} of ${slotsToday.length} posted`, state: slotsToday.every(s => s.status === 'posted') ? 'done' : 'todo', href: '/posting' })

    const logged = metrics.some(m => m.date === today)
    rows.push({ key: 'numbers', label: 'Numbers logged', detail: logged ? 'snapshot or sync today' : 'no snapshot today', state: logged ? 'done' : 'todo', href: '/connections' })

    const counted = rows.filter(r => r.state !== 'info')
    const done = counted.filter(r => r.state === 'done').length

    // Last 7 days, from what the data can show: script written, post published, numbers logged, tasks finished.
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6)
      const c = [
        scripts.some(s => localDay(s.createdAt) === day),
        postSlots.some(s => s.date === day && s.status === 'posted'),
        metrics.some(m => m.date === day),
        (() => { const dc = days.find(d => d.date === day); return !!dc && dc.tasks.length > 0 && dc.tasks.every(t => t.done) })(),
      ].filter(Boolean).length
      return { day, n: c, dow: DAYS[new Date(day + 'T12:00:00').getDay()], today: day === today }
    })
    return { rows, done, total: counted.length, week }
  }, [research, scripts, shoots, postSlots, days, metrics, dir, dirOk, today, categories])

  useEffect(() => { onSummary(profileId && loaded && p ? { done: data.done, total: data.total } : null) }, [data.done, data.total, profileId, loaded, p]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!profileId || !loaded || !p || !open) return null
  const pctDone = data.total ? Math.round((data.done / data.total) * 100) : 0
  const missing = data.rows.filter(r => r.state === 'todo').map(r => r.label.toLowerCase())

  return (
    <aside className="sd" aria-label={`Today's status for ${p.name}`}>
      <div className="sd-head">
        <div>
          <p className="sd-kicker">TODAY&apos;S STATUS</p>
          <p className="sd-title">{p.name}</p>
        </div>
        <button className="sd-x" onClick={() => setOpen(false)} aria-label="Close status panel">✕</button>
      </div>
      <div className="sd-bar" role="progressbar" aria-valuenow={pctDone} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pctDone}%` }} /></div>
      <p className="sd-score"><b>{data.done}</b> of {data.total} done · {pctDone}%</p>
      <ul className="sd-list">
        {data.rows.map(r => (
          <li key={r.key}>
            <Link href={r.href} className="sd-row" data-state={r.state}>
              <span className="sd-dot" aria-hidden>{r.state === 'done' ? '✓' : r.state === 'todo' ? '' : '–'}</span>
              <span className="sd-txt"><b>{r.label}</b><em>{r.detail}</em></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="sd-review">
        {missing.length === 0 ? 'Everything for today is done. Strong day.' : `Still open: ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}.`}
      </p>
      <div className="sd-week" aria-label="Last 7 days of activity">
        {data.week.map(w => (
          <span key={w.day} title={`${w.day}: ${w.n} of 4 activities`} data-today={w.today}>
            <i style={{ height: `${6 + w.n * 7}px`, opacity: w.n ? 1 : 0.35 }} />
            <small>{w.dow}</small>
          </span>
        ))}
      </div>
      <p className="sd-foot">Last 7 days: scripts, posts, numbers, tasks</p>
    </aside>
  )
}
