'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { PageTop, Field } from '@/components/pf/ui'
import { toast } from '@/lib/toast'
import { todayKey } from '@/lib/dates'
import { EMPTY_DIRECTION, type Direction, type Identity } from '@/lib/direction'
import { profileQuestions } from '@/lib/directionQuestions'

const blankIdentity = (): Omit<Identity, 'setAt'> => ({ statement: '', pillars: '', tone: '', look: '' })

function IdentityCard({ title, id, tint }: { title: string; id: Identity; tint?: string }) {
  const rows: [string, string][] = [['Pillars', id.pillars], ['Tone', id.tone], ['Look', id.look]]
  return (
    <div className="rounded-lg p-4" style={{ background: tint ?? 'transparent', border: '1px solid var(--border-strong)' }}>
      <p className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--pf-primary)' }}>{title.toUpperCase()}</p>
      <p className="text-[16px] font-bold mt-1" style={{ color: 'var(--pf-dark)' }}>{id.statement}</p>
      {rows.filter(r => r[1]).map(([k, v]) => (
        <p key={k} className="text-[13px] mt-1.5" style={{ color: 'var(--text-2)' }}><b>{k}:</b> {v}</p>
      ))}
    </div>
  )
}

export default function DirectionPage() {
  const profileId = useStore(s => s.profileId)
  const p = getProfile(profileId)
  const [d, setD] = useState<Direction>(EMPTY_DIRECTION)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(blankIdentity())
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const today = todayKey()

  const questions = useMemo(
    () => (d.today && d.today.date === today && d.today.questions.length ? d.today.questions : p ? profileQuestions(today, p) : []),
    [d.today, today, p],
  )

  const load = useCallback(async () => {
    if (!profileId) return
    try {
      const r = await fetch(`/api/direction?profile=${profileId}`, { cache: 'no-store' })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not load')
      const j: Direction = await r.json()
      setD(j)
      setAnswers(j.today && j.today.date === today ? j.today.answers : {})
    } catch (e) { toast((e as Error).message, 'error') }
    setLoaded(true)
  }, [profileId, today])
  useEffect(() => { setLoaded(false); load() }, [load])

  async function act(body: Record<string, unknown>, ok: string) {
    if (!profileId) return
    setBusy(true)
    try {
      const r = await fetch(`/api/direction?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Failed')
      setD(j); toast(ok); window.dispatchEvent(new Event('cos-direction-updated'))
    } catch (e) { toast((e as Error).message, 'error') }
    setBusy(false)
  }

  const answeredToday = d.today?.date === today && !!d.today.answeredAt
  const a = d.analysis
  const reviewed = !!a && !!d.today && a.forDate === d.today.date
  const awaiting = answeredToday && !reviewed

  if (!p) return null
  return (
    <div className="pf-page">
      <PageTop title="Creative Direction" sub={`One direction for ${p.name} · daily questions keep it honest`}>
        <button className="cs-btn-outline" onClick={() => { setDraft(d.identity ? { statement: d.identity.statement, pillars: d.identity.pillars, tone: d.identity.tone, look: d.identity.look } : blankIdentity()); setEditing(true) }}>
          {d.identity ? 'Edit identity' : 'Set identity'}
        </button>
      </PageTop>
      <div className="pf-body space-y-5">
        {!loaded ? <div className="pf-card text-sm" style={{ color: 'var(--muted)' }}>Loading…</div> : (
          <>
            {/* 1. The identity */}
            <div className="pf-card">
              <h3>Identity</h3>
              <p className="text-xs mt-1 mb-3" style={{ color: 'var(--muted)' }}>The single direction this profile follows right now. Everything you make should be recognisably this.</p>
              {d.identity ? <IdentityCard title="Current identity" id={d.identity} /> : (
                <div className="rounded-lg p-4 text-sm" style={{ background: 'transparent', border: '1px dashed var(--border-strong)', color: 'var(--text-2)' }}>
                  No direction set yet. Answer today&apos;s questions below or press <b>Set identity</b> and write it in your own words.
                </div>
              )}
            </div>

            {/* 2. Daily questions */}
            <div className="pf-card">
              <div className="flex items-center gap-2">
                <h3>Today&apos;s creative questions ({questions.length})</h3>
                {answeredToday && <span className="chip">answered</span>}
              </div>
              <p className="text-xs mt-1 mb-3" style={{ color: 'var(--muted)' }}>Answer honestly, in a few lines each. Your answers are compared with the current identity at the next review (morning and evening).</p>
              <div className="space-y-3">
                {questions.map((q, i) => (
                  <div key={q.id} className="rounded-lg p-3" style={{ background: 'transparent', border: '1px solid var(--border-strong)' }}>
                    <p className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--pf-primary)' }}>QUESTION {i + 1}</p>
                    <p className="text-[13px] font-bold mt-1" style={{ color: 'var(--pf-dark)' }}>{q.q}</p>
                    <textarea className="cs-input mt-2" rows={3} value={answers[q.id] ?? ''} onChange={e => setAnswers(v => ({ ...v, [q.id]: e.target.value }))} placeholder="Your answer…" />
                  </div>
                ))}
              </div>
              <button className="cs-btn mt-3" disabled={busy || !questions.some(q => (answers[q.id] ?? '').trim())}
                onClick={() => act({ action: 'answer', date: today, questions, answers }, 'Answers saved')}>
                {answeredToday ? 'Update answers' : 'Save answers'}
              </button>
              {awaiting && <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Saved. The next review (around 7am or 7pm) will tell you where these answers point.</p>}
            </div>

            {/* 3. Where it is heading */}
            {a && (
              <div className="pf-card">
                <h3>Where {p.name} is heading</h3>
                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Review of the answers from {a.forDate}</p>
                <p className="text-[14px] mt-3 whitespace-pre-wrap" style={{ color: 'var(--text)' }}>{a.summary}</p>
                {a.deviates && a.proposed && d.identity && a.decision === 'pending' && (
                  <div className="mt-4">
                    <p className="text-[13px] font-semibold mb-2" style={{ color: 'var(--pf-dark)' }}>Your answers pull away from your current identity. Which one do you want?</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <IdentityCard title="Previous identity" id={d.identity} />
                      <IdentityCard title="New identity" id={a.proposed} tint="rgba(255,255,255,0.28)" />
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <button className="cs-btn-outline" disabled={busy} onClick={() => act({ action: 'decide', choice: 'keep' }, 'Kept your previous identity')}>Keep previous identity</button>
                      <button className="cs-btn" disabled={busy} onClick={() => act({ action: 'decide', choice: 'change' }, 'Switched to the new identity')}>Switch to the new identity</button>
                    </div>
                  </div>
                )}
                {a.decision === 'kept' && a.deviates && <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>You kept your previous identity.</p>}
                {a.decision === 'changed' && <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>You switched to the new identity above.</p>}
                {!a.deviates && <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>Your answers fit the current identity, so nothing needs changing.</p>}
              </div>
            )}

            {/* 4. History */}
            {d.history.length > 0 && (
              <details className="pf-card">
                <summary className="cursor-pointer font-semibold text-[14px]">Past identities ({d.history.length})</summary>
                <div className="space-y-3 mt-3">
                  {d.history.map((h, i) => <div key={i}><p className="text-[11px] mb-1" style={{ color: 'var(--muted)' }}>{h.date}{h.note ? ` · ${h.note}` : ''}</p><IdentityCard title="Identity" id={h.identity} /></div>)}
                </div>
              </details>
            )}
          </>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(20,24,30,.45)' }} onClick={() => setEditing(false)}>
          <div className="pf-card w-full overflow-y-auto" style={{ maxWidth: 560, maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <h3 className="mb-3">{d.identity ? 'Edit identity' : 'Set identity'}</h3>
            <Field label="One-line direction"><textarea className="cs-input" rows={2} value={draft.statement} onChange={e => setDraft({ ...draft, statement: e.target.value })} placeholder="e.g. Quiet, warm stories about growing up in Lahore" /></Field>
            <Field label="Pillars (3 to 5 recurring themes)"><input className="cs-input" value={draft.pillars} onChange={e => setDraft({ ...draft, pillars: e.target.value })} /></Field>
            <Field label="Tone (how it sounds)"><input className="cs-input" value={draft.tone} onChange={e => setDraft({ ...draft, tone: e.target.value })} /></Field>
            <Field label="Look (how it looks)"><input className="cs-input" value={draft.look} onChange={e => setDraft({ ...draft, look: e.target.value })} /></Field>
            <div className="flex gap-2 mt-2">
              <button className="cs-btn-outline" onClick={() => setEditing(false)}>Cancel</button>
              <button className="cs-btn flex-1" disabled={busy || !draft.statement.trim()} onClick={async () => { await act({ action: 'setIdentity', identity: draft }, 'Identity saved'); setEditing(false) }}>Save identity</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
