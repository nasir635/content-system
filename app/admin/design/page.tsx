'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession, loadSession } from '@/lib/session'
import { useDesign, setRule, EMPTY_DESIGN } from '@/lib/design'
import { PHOTO_SLOTS } from '@/lib/cine'
import { GlobalControls, ImagePick } from '@/components/design/controls'
import { toast } from '@/lib/toast'

const SECTIONS = ['Profiles & live demo', 'What\'s inside (features)', 'How you get in', 'Pricing']
const PREVIEWS: [string, string][] = [['Homepage', '/'], ['Choose profile', '/profiles'], ['Strategy', '/strategy'], ['Scripts', '/scripts'], ['Shooting', '/shooting'], ['Calendar', '/calendar']]

export default function DesignStudio() {
  const router = useRouter()
  const sess = useSession()
  const design = useDesign(s => s.design)
  const dirty = useDesign(s => s.dirty)
  const patch = useDesign(s => s.patch)
  const [tab, setTab] = useState<'site' | 'photos' | 'layout'>('site')
  const [prev, setPrev] = useState('/')
  const [saving, setSaving] = useState(false)
  const [order, setOrder] = useState([0, 1, 2, 3])
  const [dragI, setDragI] = useState<number | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => { loadSession(); useDesign.getState().load() }, [])
  useEffect(() => { if (sess.loaded && sess.role !== 'owner') router.replace(sess.role === 'user' ? '/profiles' : '/login') }, [sess.loaded, sess.role, router])

  // keep the preview in step with every edit
  const push = () => frame.current?.contentWindow?.postMessage({ type: 'design-preview', design }, location.origin)
  useEffect(() => { push(); const t = setTimeout(push, 1500); return () => clearTimeout(t) }, [design, prev]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    setSaving(true); const r = await useDesign.getState().save(); setSaving(false)
    toast(r.ok ? 'Saved. Everyone now sees this design.' : (r.error || 'Could not save'), r.ok ? 'success' : 'error')
  }
  function applyOrder(next: number[]) {
    setOrder(next)
    patch(d => {
      setRule(d, '/', '.lp-wrap', { display: 'flex', 'flex-direction': 'column' })
      next.forEach((secIdx, pos) => setRule(d, '/', `.lp-wrap > section:nth-child(${secIdx + 1})`, { order: String(pos) }))
      return d
    })
  }
  const hidden = (i: number) => design.rules.find(r => r.route === '/' && r.sel === `.lp-wrap > section:nth-child(${i + 1})`)?.props.display === 'none'
  const toggleHide = (i: number) => patch(d => setRule(d, '/', `.lp-wrap > section:nth-child(${i + 1})`, { display: hidden(i) ? '' : 'none' }))

  if (sess.role !== 'owner') return <div className="p-8">Checking access…</div>

  return (
    <div className="min-h-screen" style={{ color: 'var(--text)' }}>
      <header className="flex flex-wrap items-center gap-3 px-5 py-4" style={{ background: 'rgba(14,38,48,.88)', color: '#fff' }}>
        <Link href="/admin" className="underline text-sm">← Admin</Link>
        <h1 className="text-xl" style={{ fontWeight: 500 }}>Design Studio</h1>
        <span className="flex-1" />
        <Link href="/?edit=1" onClick={() => useDesign.getState().setEditing(true)} className="cs-btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.6)' }}>Click-to-edit on the live site</Link>
        <button className="cs-btn" onClick={save} disabled={saving || !dirty}>{saving ? 'Saving…' : dirty ? 'Save for everyone' : 'Saved'}</button>
      </header>

      <div className="grid gap-4 p-4 lg:grid-cols-[420px_1fr]" style={{ alignItems: 'start' }}>
        <section className="ds-light rounded-[28px] p-4" style={{ background: 'rgba(14,38,48,.9)', color: '#fff' }} data-design-ui>
          <nav className="ds-tabs">
            {([['site', 'Whole site'], ['photos', 'Photos'], ['layout', 'Homepage layout']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
          </nav>
          {tab === 'site' && <GlobalControls />}
          {tab === 'photos' && (
            <div className="ds-sec">
              <p className="ds-note">Drop a picture on any slot to replace it everywhere that photo appears. Press Save to publish.</p>
              <div className="grid grid-cols-2 gap-3">
                {PHOTO_SLOTS.map(s => {
                  const url = design.images[s.key] ?? `/img/${s.key}.jpg`
                  return (
                    <div key={s.key} className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.25)' }}>
                      <div style={{ height: 84, background: `url(${url}) center/cover` }} />
                      <div className="p-2 text-[11px]" style={{ lineHeight: 1.3 }}>
                        <div style={{ opacity: .85 }}>{s.label}</div>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          <ImagePick label="Replace" onUrl={u => patch(d => { d.images[s.key] = u; return d })} />
                          {design.images[s.key] && <button className="ds-btn ghost" onClick={() => patch(d => { delete d.images[s.key]; return d })}>Reset</button>}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          {tab === 'layout' && (
            <div className="ds-sec">
              <p className="ds-note">Drag the sections to reorder the homepage. Use the eye to hide one. For anything finer, use click-to-edit on the live site.</p>
              <ul className="grid gap-2">
                {order.map((secIdx, pos) => (
                  <li key={secIdx} draggable onDragStart={() => setDragI(pos)} onDragOver={e => e.preventDefault()}
                    onDrop={() => { if (dragI === null || dragI === pos) return; const n = [...order]; const [m] = n.splice(dragI, 1); n.splice(pos, 0, m); setDragI(null); applyOrder(n) }}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3" style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.3)', cursor: 'grab', opacity: hidden(secIdx) ? .5 : 1 }}>
                    <span aria-hidden style={{ opacity: .7 }}>⠿</span><span className="flex-1">{SECTIONS[secIdx]}</span>
                    <button className="ds-btn ghost" onClick={() => toggleHide(secIdx)}>{hidden(secIdx) ? 'Show' : 'Hide'}</button>
                    <button className="ds-btn ghost" disabled={pos === 0} onClick={() => { const n = [...order]; [n[pos - 1], n[pos]] = [n[pos], n[pos - 1]]; applyOrder(n) }}>↑</button>
                    <button className="ds-btn ghost" disabled={pos === order.length - 1} onClick={() => { const n = [...order]; [n[pos + 1], n[pos]] = [n[pos], n[pos + 1]]; applyOrder(n) }}>↓</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="ds-foot" style={{ marginTop: 18 }}>
            <button className="ds-btn ghost" onClick={() => { if (confirm('Reset the whole design to the original look? (Press Save afterwards to publish it.)')) { useDesign.getState().set(structuredClone(EMPTY_DESIGN)); setOrder([0, 1, 2, 3]) } }}>Reset everything</button>
            <button className="ds-btn ghost" onClick={() => useDesign.getState().load()}>Discard unsaved</button>
          </div>
        </section>

        <section className="rounded-[28px] overflow-hidden" style={{ border: '1px solid rgba(255,255,255,.6)', background: 'rgba(255,255,255,.3)' }}>
          <div className="flex flex-wrap gap-2 p-3">
            {PREVIEWS.map(([l, h]) => <button key={h} className={prev === h ? 'cs-btn' : 'cs-btn-outline'} onClick={() => setPrev(h)}>{l}</button>)}
          </div>
          <iframe ref={frame} title="Live preview" src={prev} onLoad={push} style={{ width: '100%', height: 'calc(100vh - 150px)', minHeight: 520, border: 0, background: 'transparent' }} />
        </section>
      </div>
    </div>
  )
}
