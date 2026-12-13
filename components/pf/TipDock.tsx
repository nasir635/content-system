'use client'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '@/lib/store'
import { useMerged } from '@/lib/analytics'
import { getProfile } from '@/lib/profiles'
import { todayKey } from '@/lib/dates'
import { toast } from '@/lib/toast'

const copy = (t: string) => { navigator.clipboard?.writeText(t); toast('Copied') }

/** "Today's tips": no-shoot ideas (stock footage or text, with music) researched from viral videos in this profile's field. */
export function TipDock({ open, setOpen, onSummary }: { open: boolean; setOpen: (v: boolean) => void; onSummary: (n: number | null) => void }) {
  const profileId = useStore(s => s.profileId)
  const loaded = useStore(s => s.loaded)
  const { research } = useMerged()
  const p = getProfile(profileId)
  const [sel, setSel] = useState<string | null>(null)
  const today = todayKey()

  const { tips, date } = useMemo(() => {
    const all = research.filter(r => r.tip && r.status !== 'dismissed')
    const latest = all.reduce((m, r) => (r.date > m ? r.date : m), '')
    const day = all.some(r => r.date === today) ? today : latest
    return { tips: all.filter(r => r.date === day).sort((a, b) => a.id.localeCompare(b.id)), date: day }
  }, [research, today])

  useEffect(() => { onSummary(profileId && loaded && p ? tips.length : null) }, [tips.length, profileId, loaded, p]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!profileId || !loaded || !p || !open) return null

  return (
    <aside className="sd sd-tip" aria-label={`Today's no-shoot tips for ${p.name}`}>
      <div className="sd-head">
        <div>
          <p className="sd-kicker">TODAY&apos;S TIPS · NO SHOOTING</p>
          <p className="sd-title">{tips.length ? `${tips.length} ideas for ${p.name}` : `Ideas for ${p.name}`}</p>
        </div>
        <button className="sd-x" onClick={() => setOpen(false)} aria-label="Close tips panel">✕</button>
      </div>
      {tips.length > 0 && date !== today && <p className="sd-note">Latest batch, from {date}. Fresh ones arrive with the next research run.</p>}
      {tips.length === 0 ? (
        <p className="sd-note" style={{ marginTop: 10 }}>No tips yet. The daily research writes at least 5 no-shoot ideas per profile (stock footage or text, plus music), each modelled on a viral video in this field.</p>
      ) : (
        <ul className="sd-list" style={{ marginTop: 10 }}>
          {tips.map((r, i) => {
            const t = r.tip!
            const on = sel === r.id
            return (
              <li key={r.id} className="sd-tipcard" data-on={on}>
                <button className="sd-tiphead" onClick={() => setSel(on ? null : r.id)} aria-expanded={on}>
                  <span className="sd-num">{i + 1}</span>
                  <span className="sd-txt"><b>{r.title}</b><em>{r.category ?? 'General'} · {t.format}{t.durationSec ? ` · ${t.durationSec}s` : ''}</em></span>
                </button>
                {on && (
                  <div className="sd-tipbody">
                    <p className="sd-lab">Category: {r.category ?? 'General'}</p>
                    <p>{t.concept}</p>
                    <p className="sd-lab">Why it works</p>
                    <p>{t.why}</p>
                    {t.refUrl && <p><a href={t.refUrl} target="_blank" rel="noreferrer">▶ Viral reference{t.refHandle ? ` ${t.refHandle}` : ''}{t.refStats ? ` · ${t.refStats}` : ''}</a></p>}
                    {!!t.stock?.length && <><p className="sd-lab">Footage / images to use</p><ul>{t.stock.map((x, k) => <li key={k}><a href={x.url} target="_blank" rel="noreferrer">{x.label} ↗</a></li>)}</ul></>}
                    {!!t.overlay?.length && <><p className="sd-lab">Text on screen <button className="sd-mini" onClick={() => copy(t.overlay!.join('\n'))}>copy</button></p><ol>{t.overlay.map((x, k) => <li key={k}>{x}</li>)}</ol></>}
                    {!!t.music?.length && <><p className="sd-lab">Music</p><ul>{t.music.map((m, k) => <li key={k}><a href={m.url} target="_blank" rel="noreferrer">{m.name} ↗</a>{m.licence ? <small> · {m.licence}</small> : null}</li>)}</ul></>}
                    {!!t.steps?.length && <><p className="sd-lab">Build it</p><ol>{t.steps.map((x, k) => <li key={k}>{x}</li>)}</ol></>}
                    {t.caption && <><p className="sd-lab">Caption <button className="sd-mini" onClick={() => copy(t.caption!)}>copy</button></p><p>{t.caption}</p></>}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
