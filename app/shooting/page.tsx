'use client'
import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import type { ShootItem } from '@/lib/types'
import { PageTop, Modal, Field, Empty } from '@/components/pf/ui'
import { PosterCard, PosterGrid } from '@/components/pf/poster'
import { WEEKDAYS_LONG } from '@/lib/dates'

const PHOTOS = ['shooting', 'p9', 'p8', 'p2', 'p3', 'references', 'moodboard', 'p1']
const NEXT: Record<ShootItem['status'], ShootItem['status']> = { todo: 'prepped', prepped: 'shot', shot: 'todo' }
const blank = (): ShootItem => ({ id: uuid(), title: '', details: '', location: '', weekday: undefined, prep: '', afterShoot: '', status: 'todo', createdAt: new Date().toISOString() })

export default function ShootingPage() {
  const profileId = useStore(s => s.profileId)
  const p = getProfile(profileId)!
  const { shoots, shootBrief, scripts } = useStore()
  const patch = useStore(s => s.patch)
  const [edit, setEdit] = useState<ShootItem | null>(null)
  const [briefOpen, setBriefOpen] = useState(shoots.length === 0)

  const save = (s: ShootItem) => patch(d => ({ shoots: d.shoots.some(x => x.id === s.id) ? d.shoots.map(x => x.id === s.id ? s : x) : [...d.shoots, s] }))
  const answered = p.questions.filter(q => shootBrief[q.id]?.trim()).length
  const groups: { key: string; label: string; items: ShootItem[] }[] = [
    ...[1, 2, 3, 4, 5, 6, 0].map(wd => ({ key: String(wd), label: WEEKDAYS_LONG[wd], items: shoots.filter(s => s.weekday === wd && !s.date) })),
    { key: 'none', label: 'Unscheduled / specific date', items: shoots.filter(s => s.weekday === undefined || s.date) },
  ].filter(g => g.items.length)

  return (
    <div className="pf-page">
      <PageTop title="Shooting Requirements" sub={`What needs to be shot for ${p.name} · ${shoots.filter(s => s.status === 'shot').length}/${shoots.length} shot`}>
        <button className="cs-btn-outline" onClick={() => setBriefOpen(v => !v)}>Brief cards ({answered}/{p.questions.length})</button>
        <button className="cs-btn" onClick={() => setEdit(blank())}>+ Requirement</button>
      </PageTop>
      <div className="pf-body wide space-y-5">
        {briefOpen && (
          <div className="pf-card">
            <h3>Shooting brief — answer in your own words</h3>
            <p className="text-xs mt-1 mb-4" style={{ color: 'var(--muted)' }}>These cards define what {p.name} needs on camera. Answers autosave and become the reference when you add requirements below.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {p.questions.map((q, i) => (
                <div key={q.id} className="rounded-lg p-3" style={{ background: 'var(--pf-light)', border: '1px solid var(--border)' }}>
                  <p className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--pf-primary)' }}>CARD {i + 1}</p>
                  <p className="text-[13px] font-bold mt-1" style={{ color: 'var(--pf-dark)' }}>{q.q}</p>
                  <textarea className="cs-input mt-2" rows={3} placeholder={q.hint} value={shootBrief[q.id] ?? ''}
                    onChange={e => patch(d => ({ shootBrief: { ...d.shootBrief, [q.id]: e.target.value } }))} />
                </div>
              ))}
            </div>
          </div>
        )}

        {shoots.length === 0 ? (
          <div className="pf-card"><Empty title="No shooting requirements yet" hint="Answer the brief cards, then add each thing that must be shot — with its prep and after-shoot needs.">
            <button className="cs-btn mt-2" onClick={() => setEdit(blank())}>Add the first requirement</button></Empty></div>
        ) : (
          <PosterGrid>
            {groups.flatMap(g => g.items.map(s => ({ s, day: g.key === 'none' ? 'Unscheduled' : g.label }))).map(({ s, day }, i) => (
              <PosterCard key={s.id} photo={PHOTOS[i % PHOTOS.length]} title={s.title || 'Untitled requirement'}
                badge={<button aria-label={`Status ${s.status}, tap to change`} onClick={e => { e.stopPropagation(); save({ ...s, status: NEXT[s.status] }) }}>{s.status}</button>}
                desc={[s.details, s.prep && `Prep: ${s.prep}`].filter(Boolean).join(' · ')}
                tags={[day, s.location, s.scriptId && scripts.find(x => x.id === s.scriptId)?.title].filter(Boolean) as string[]}
                action="Open" onAction={() => setEdit(s)} />
            ))}
          </PosterGrid>
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && shoots.some(s => s.id === edit.id) ? 'Edit requirement' : 'New requirement'} width={560}>
        {edit && (
          <>
            <Field label="What needs to be shot"><input autoFocus className="cs-input" value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Details"><textarea className="cs-input" rows={3} value={edit.details} onChange={e => setEdit({ ...edit, details: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Location / time"><input className="cs-input" value={edit.location ?? ''} onChange={e => setEdit({ ...edit, location: e.target.value })} /></Field>
              <Field label="Shoot day">
                <select className="cs-input" value={edit.weekday ?? ''} onChange={e => setEdit({ ...edit, weekday: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">— none —</option>{[1, 2, 3, 4, 5, 6, 0].map(w => <option key={w} value={w}>{WEEKDAYS_LONG[w]}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Prepare before"><textarea className="cs-input" rows={2} value={edit.prep} onChange={e => setEdit({ ...edit, prep: e.target.value })} /></Field>
            <Field label="After-shoot needs"><textarea className="cs-input" rows={2} value={edit.afterShoot} onChange={e => setEdit({ ...edit, afterShoot: e.target.value })} /></Field>
            <Field label="Linked script">
              <select className="cs-input" value={edit.scriptId ?? ''} onChange={e => setEdit({ ...edit, scriptId: e.target.value || undefined })}>
                <option value="">— none —</option>{scripts.map(s => <option key={s.id} value={s.id}>{s.title} ({s.status})</option>)}
              </select>
            </Field>
            <div className="flex gap-2">
              {shoots.some(s => s.id === edit.id) && <button className="cs-btn-outline" onClick={() => { patch(d => ({ shoots: d.shoots.filter(x => x.id !== edit.id) })); setEdit(null) }}>Delete</button>}
              <button className="cs-btn flex-1" onClick={() => { if (!edit.title.trim()) return; save(edit); setEdit(null) }}>Save</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
