'use client'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import type { DayCell, DayTask } from '@/lib/types'
import { MonthGrid, MonthNav, useMonth } from '@/components/pf/MonthGrid'
import { PageTop } from '@/components/pf/ui'
import { daysInMonth, ymd } from '@/lib/dates'
import { toast } from '@/lib/toast'

export default function CalendarPage() {
  const mo = useMonth()
  const days = useStore(s => s.days)
  const shoots = useStore(s => s.shoots)
  const postSlots = useStore(s => s.postSlots)
  const patch = useStore(s => s.patch)

  const upd = (date: string, fn: (c: DayCell) => DayCell) =>
    patch(d => {
      const cur = d.days.find(x => x.date === date) ?? { date, goal: '', tasks: [] }
      const next = fn(cur)
      const rest = d.days.filter(x => x.date !== date)
      return { days: next.goal || next.tasks.length ? [...rest, next] : rest }
    })

  const monthPrefix = `${mo.y}-${String(mo.m + 1).padStart(2, '0')}`
  const monthCells = days.filter(d => d.date.startsWith(monthPrefix))
  const total = monthCells.reduce((a, c) => a + c.tasks.length, 0)
  const done = monthCells.reduce((a, c) => a + c.tasks.filter(t => t.done).length, 0)

  function resetMonth() {
    if (!confirm(`Clear every goal and task in ${mo.label}? This cannot be undone.`)) return
    patch(d => ({ days: d.days.filter(x => !x.date.startsWith(monthPrefix)) }))
    toast('Month reset')
  }
  function copyToNext() {
    // carry unfinished tasks of this month into the first days of next month as a starting point
    const unfinished = monthCells.flatMap(c => c.tasks.filter(t => !t.done).map(t => t.text))
    if (!unfinished.length) { toast('No unfinished tasks to carry over'); return }
    const nd = new Date(mo.y, mo.m + 1, 1)
    const key = ymd(nd.getFullYear(), nd.getMonth(), 1)
    upd(key, c => ({ ...c, tasks: [...c.tasks, ...unfinished.map(text => ({ id: uuid(), text, done: false }))] }))
    toast(`Carried ${unfinished.length} unfinished tasks to the 1st of next month`)
  }

  return (
    <div className="pf-page">
      <PageTop title="Goals Calendar" sub={`${done}/${total} tasks done in ${mo.label}`}>
        <MonthNav label={mo.label} shift={mo.shift} reset={mo.reset} />
        <button className="cs-btn-outline" onClick={copyToNext}>Carry unfinished →</button>
        <button className="cs-btn-outline" onClick={resetMonth}>Reset month</button>
      </PageTop>
      <div className="pf-body">
        <MonthGrid y={mo.y} m={mo.m} render={(key, _d, wd) => {
          const cell = days.find(x => x.date === key) ?? { date: key, goal: '', tasks: [] }
          const dayShoots = shoots.filter(s => s.date === key || (s.weekday === wd && !s.date))
          const dayPosts = postSlots.filter(s => s.date === key)
          const setTask = (id: string, patchT: Partial<DayTask>) => upd(key, c => ({ ...c, tasks: c.tasks.map(t => t.id === id ? { ...t, ...patchT } : t) }))
          return (
            <>
              <textarea className="pf-field font-semibold" rows={2} placeholder="Goal for the day…" value={cell.goal}
                style={{ fontSize: 12.5, color: 'var(--pf-dark)' }}
                onChange={e => upd(key, c => ({ ...c, goal: e.target.value }))} />
              <div className="flex-1 space-y-0.5">
                {cell.tasks.map(t => (
                  <div key={t.id} className="flex items-start gap-1.5 group">
                    <input type="checkbox" checked={t.done} onChange={e => setTask(t.id, { done: e.target.checked })} style={{ marginTop: 6, accentColor: 'var(--pf-primary)' }} />
                    <input className="pf-field" value={t.text} onChange={e => setTask(t.id, { text: e.target.value })}
                      style={{ textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--muted)' : undefined }} />
                    <button className="opacity-0 group-hover:opacity-100 text-xs" style={{ color: 'var(--muted)' }}
                      onClick={() => upd(key, c => ({ ...c, tasks: c.tasks.filter(x => x.id !== t.id) }))}>✕</button>
                  </div>
                ))}
              </div>
              <button className="pf-ghost" onClick={() => upd(key, c => ({ ...c, tasks: [...c.tasks, { id: uuid(), text: '', done: false }] }))}>+ task</button>
              {(dayShoots.length > 0 || dayPosts.length > 0) && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {dayShoots.map(s => <span key={s.id} className="chip" title={s.details} style={{ background: 'var(--pf-light)', fontSize: 10 }}>📷 {s.title.slice(0, 22)}</span>)}
                  {dayPosts.map(s => <span key={s.id} className="chip" title={s.title} style={{ background: 'var(--primary-soft)', color: 'var(--pf-primary)', fontSize: 10 }}>↗ {s.title.slice(0, 20)}</span>)}
                </div>
              )}
            </>
          )
        }} />
        <p className="text-[11px] mt-4" style={{ color: 'var(--muted)' }}>Goals and tasks save automatically. 📷 marks recurring shoot days from Shooting Requirements; ↗ marks scheduled posts. {daysInMonth(mo.y, mo.m)} days this month.</p>
      </div>
    </div>
  )
}
