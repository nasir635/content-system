'use client'
import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import { PLATFORMS, type Platform, type PostSlot, type TemplateSlot } from '@/lib/types'
import { MonthGrid, MonthNav, useMonth } from '@/components/pf/MonthGrid'
import { PageTop, Modal, Field } from '@/components/pf/ui'
import { WEEKDAYS_LONG, daysInMonth, ymd } from '@/lib/dates'
import { toast } from '@/lib/toast'

const FORMATS = ['reel', 'carousel', 'story', 'video', 'photo', 'pin', 'post']
const NEXT: Record<PostSlot['status'], PostSlot['status']> = { idea: 'scheduled', scheduled: 'posted', posted: 'idea' }
const DOT: Record<PostSlot['status'], string> = { idea: '#B8C4D6', scheduled: 'var(--pf-a1)', posted: '#1E8A4C' }

export default function PostingPage() {
  const mo = useMonth()
  const { postSlots, postTemplate, scripts } = useStore()
  const patch = useStore(s => s.patch)
  const [edit, setEdit] = useState<PostSlot | null>(null)
  const [tplOpen, setTplOpen] = useState(false)

  const save = (s: PostSlot) => patch(d => ({ postSlots: d.postSlots.some(x => x.id === s.id) ? d.postSlots.map(x => x.id === s.id ? s : x) : [...d.postSlots, s] }))
  const remove = (id: string) => patch(d => ({ postSlots: d.postSlots.filter(x => x.id !== id) }))

  function fillFromTemplate() {
    const add: PostSlot[] = []
    for (let day = 1; day <= daysInMonth(mo.y, mo.m); day++) {
      const key = ymd(mo.y, mo.m, day), wd = new Date(mo.y, mo.m, day).getDay()
      postTemplate.filter(t => t.weekday === wd).forEach(t => {
        if (!postSlots.some(s => s.date === key && s.title === t.title)) add.push({ id: uuid(), date: key, time: t.time, platform: t.platform, format: t.format, title: t.title, status: 'idea' })
      })
    }
    patch(d => ({ postSlots: [...d.postSlots, ...add] }))
    toast(add.length ? `Added ${add.length} slots from your weekly template` : 'Template slots already in place')
  }

  const prefix = `${mo.y}-${String(mo.m + 1).padStart(2, '0')}`
  const monthSlots = postSlots.filter(s => s.date.startsWith(prefix))

  return (
    <div className="pf-page">
      <PageTop title="Posting Calendar" sub={`${monthSlots.filter(s => s.status === 'posted').length}/${monthSlots.length} posted in ${mo.label}`}>
        <MonthNav label={mo.label} shift={mo.shift} reset={mo.reset} />
        <button className="cs-btn-outline" onClick={() => setTplOpen(true)}>Weekly template</button>
        <button className="cs-btn" onClick={fillFromTemplate}>Fill month</button>
      </PageTop>
      <div className="pf-body">
        <MonthGrid y={mo.y} m={mo.m} render={(key) => {
          const slots = postSlots.filter(s => s.date === key).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
          return (
            <>
              <div className="flex-1 space-y-1">
                {slots.map(s => (
                  <div key={s.id} className="rounded-md p-1.5 cursor-pointer" style={{ background: 'var(--pf-light)', borderLeft: `3px solid ${DOT[s.status]}` }}
                    onClick={() => setEdit(s)}>
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[10px] font-bold" style={{ color: 'var(--text-2)' }}>
                      <span>{PLATFORMS.find(p => p.id === s.platform)?.short}</span><span>{s.format}</span>{s.time && <span>· {s.time}</span>}
                      <button className="chip" style={{ fontSize: 9, padding: '0 5px', cursor: 'pointer' }}
                        onClick={e => { e.stopPropagation(); save({ ...s, status: NEXT[s.status] }) }} title="Click to advance status">{s.status}</button>
                    </div>
                    <p className="text-[11.5px] font-semibold leading-snug mt-0.5" style={{ color: 'var(--pf-dark)' }}>{s.title}</p>
                  </div>
                ))}
              </div>
              <button className="pf-ghost" onClick={() => setEdit({ id: uuid(), date: key, platform: 'instagram', format: 'reel', title: '', status: 'idea' })}>+ post</button>
            </>
          )
        }} />
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && postSlots.some(s => s.id === edit.id) ? 'Edit post' : 'Plan a post'}>
        {edit && (
          <>
            <Field label="What are you posting?"><input autoFocus className="cs-input" value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Platform">
                <select className="cs-input" value={edit.platform} onChange={e => setEdit({ ...edit, platform: e.target.value as Platform })}>
                  {PLATFORMS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </Field>
              <Field label="Format">
                <select className="cs-input" value={edit.format} onChange={e => setEdit({ ...edit, format: e.target.value })}>{FORMATS.map(f => <option key={f}>{f}</option>)}</select>
              </Field>
              <Field label="Time"><input type="time" className="cs-input" value={edit.time ?? ''} onChange={e => setEdit({ ...edit, time: e.target.value })} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><input type="date" className="cs-input" value={edit.date} onChange={e => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Status">
                <select className="cs-input" value={edit.status} onChange={e => setEdit({ ...edit, status: e.target.value as PostSlot['status'] })}>
                  <option value="idea">idea</option><option value="scheduled">scheduled</option><option value="posted">posted</option>
                </select>
              </Field>
            </div>
            <Field label="Linked script">
              <select className="cs-input" value={edit.scriptId ?? ''} onChange={e => setEdit({ ...edit, scriptId: e.target.value || undefined })}>
                <option value="">— none —</option>{scripts.map(s => <option key={s.id} value={s.id}>{s.title} ({s.status})</option>)}
              </select>
            </Field>
            <Field label="Caption"><textarea className="cs-input" rows={3} value={edit.caption ?? ''} onChange={e => setEdit({ ...edit, caption: e.target.value })} /></Field>
            <div className="flex gap-2">
              {postSlots.some(s => s.id === edit.id) && <button className="cs-btn-outline" onClick={() => { remove(edit.id); setEdit(null) }}>Delete</button>}
              <button className="cs-btn flex-1" onClick={() => { if (!edit.title.trim()) return; save(edit); setEdit(null) }}>Save</button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title="Weekly posting template" width={620}>
        <p className="text-xs" style={{ color: 'var(--text-2)' }}>Your recurring week. “Fill month” turns this into post slots for the visible month without duplicating ones already there.</p>
        <div className="space-y-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map(wd => (
            <div key={wd}>
              <p className="pf-label mt-2 mb-1">{WEEKDAYS_LONG[wd]}</p>
              {postTemplate.filter(t => t.weekday === wd).map(t => (
                <div key={t.id} className="flex items-center gap-2 mb-1">
                  <input className="cs-input" style={{ padding: '5px 8px', fontSize: 12.5 }} value={t.title} onChange={e => patch(d => ({ postTemplate: d.postTemplate.map(x => x.id === t.id ? { ...x, title: e.target.value } : x) }))} />
                  <input type="time" className="cs-input" style={{ width: 110, padding: '5px 8px', fontSize: 12.5 }} value={t.time ?? ''} onChange={e => patch(d => ({ postTemplate: d.postTemplate.map(x => x.id === t.id ? { ...x, time: e.target.value } : x) }))} />
                  <button style={{ color: 'var(--muted)' }} onClick={() => patch(d => ({ postTemplate: d.postTemplate.filter(x => x.id !== t.id) }))}>✕</button>
                </div>
              ))}
              <button className="pf-ghost" onClick={() => patch(d => ({ postTemplate: [...d.postTemplate, { id: uuid(), weekday: wd, platform: 'instagram', format: 'reel', title: 'New post', time: '18:00' } as TemplateSlot] }))}>+ add to {WEEKDAYS_LONG[wd]}</button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}
