'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useDesign, setRule, getRule, type Design } from '@/lib/design'
import { useSession, loadSession } from '@/lib/session'
import { toast } from '@/lib/toast'
import { GlobalControls, Row, Slider, Color, Select, ImagePick, FONTS, toHex, rgba } from './controls'

const SKIP_TAGS = new Set(['STYLE', 'SCRIPT', 'NOSCRIPT', 'LINK'])
const STATE_CLASS = /^(in|js|active|open|rv|group|peer|hover|focus)$/

/** Structural CSS path from <body>: stable across visits as long as the page markup is. */
function cssPath(el: Element): string {
  const parts: string[] = []
  let n: Element | null = el
  while (n && n !== document.body) {
    const p: Element | null = n.parentElement
    if (!p) break
    parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${Array.prototype.indexOf.call(p.children, n) + 1})`)
    n = p
  }
  return 'body > ' + parts.join(' > ')
}
/** A selector for "everything like this": tag + its component classes, or '' if it has none. */
function likeSel(el: Element): string {
  const cls = [...el.classList].filter(c => !STATE_CLASS.test(c) && /^[a-z][a-z0-9-]*$/i.test(c) && /^(pf-|cs-|cine|glass|lp-|app-|nav-|tile|pill|chip|dev|rbtn|fog|stat|kpi|card|btn|badge)/.test(c)).slice(0, 2)
  return cls.length ? el.tagName.toLowerCase() + cls.map(c => '.' + c).join('') : ''
}
const px = (s: string) => parseFloat(s) || 0
const isLeaf = (el: Element) => [...el.childNodes].every(n => n.nodeType === 3 || (n.nodeType === 1 && (n as Element).tagName === 'BR')) && !!el.textContent?.trim()

const PAGES: [string, string][] = [
  ['Homepage', '/'], ['Choose profile', '/profiles'], ['Strategy', '/strategy'], ['Daily research', '/research'], ['Overview', '/overview'], ['Goals calendar', '/calendar'],
  ['Shooting', '/shooting'], ['Posting calendar', '/posting'], ['Today', '/today'], ['Inspirations', '/inspirations'], ['Scripts', '/scripts'], ['References', '/references'],
  ['Moodboard', '/moodboard'], ['Before writing', '/before-script'], ['Before posting', '/before-post'], ['After posting', '/after-post'],
  ['Categories', '/categories'], ['Planner', '/planner'], ['Connections', '/connections'], ['Settings', '/settings'], ['Account', '/account'],
]
const SHADOWS: [string, string][] = [['Keep', ''], ['None', 'none'], ['Soft', '0 16px 32px -18px rgba(8,32,42,.45)'], ['Strong', '0 34px 60px -24px rgba(4,16,22,.75)'], ['Glow', '0 0 40px rgba(255,255,255,.55)']]

export function DesignEditor() {
  const path = usePathname()
  const router = useRouter()
  const sess = useSession()
  const editing = useDesign(s => s.editing)
  const dirty = useDesign(s => s.dirty)
  const design = useDesign(s => s.design)
  const patch = useDesign(s => s.patch)
  const [sel, setSel] = useState<Element | null>(null)
  const [tab, setTab] = useState<'element' | 'site' | 'pages'>('element')
  const [scope, setScope] = useState<'one' | 'like' | 'likeAll'>('one')
  const [hover, setHover] = useState<DOMRect | null>(null)
  const [selRect, setSelRect] = useState<DOMRect | null>(null)
  const [dropRect, setDropRect] = useState<DOMRect | null>(null)
  const [saving, setSaving] = useState(false)
  const [, bump] = useState(0)
  const selRef = useRef<Element | null>(null)
  selRef.current = sel
  const drag = useRef<{ el: Element; x: number; y: number; on: boolean; target: Element | null } | null>(null)
  const inAdmin = path.startsWith('/admin') || path === '/login'

  useEffect(() => { if (!sess.loaded) loadSession() }, [sess.loaded])
  const isOwner = sess.role === 'owner'
  const active = editing && isOwner && !inAdmin

  useEffect(() => { document.documentElement.classList.toggle('design-editing', active); if (!active) { setSel(null); setHover(null) } }, [active])
  useEffect(() => { setSel(null); setSelRect(null) }, [path])

  const ui = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('[data-design-ui]')

  // selection overlay position
  const measure = useCallback(() => { setSelRect(sel && sel.isConnected ? sel.getBoundingClientRect() : null) }, [sel])
  useEffect(() => {
    if (!active) return
    measure()
    const f = () => measure()
    window.addEventListener('scroll', f, true); window.addEventListener('resize', f)
    const t = setInterval(f, 400)
    return () => { window.removeEventListener('scroll', f, true); window.removeEventListener('resize', f); clearInterval(t) }
  }, [active, measure, design])

  // capture all page interaction while editing
  useEffect(() => {
    if (!active) return
    const block = (e: Event) => { if (ui(e.target)) return; e.preventDefault(); e.stopPropagation() }
    const down = (e: PointerEvent) => {
      if (ui(e.target)) return
      e.preventDefault(); e.stopPropagation()
      const t = e.target as Element
      const el = selRef.current && selRef.current.isConnected && selRef.current.contains(t) ? selRef.current : t
      drag.current = { el, x: e.clientX, y: e.clientY, on: false, target: null }
    }
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d) { if (!ui(e.target)) setHover((e.target as Element).getBoundingClientRect?.() ?? null); return }
      if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 && d.el.parentElement) d.on = true
      if (d.on) {
        const parent = d.el.parentElement!
        const sibs = [...parent.children].filter(c => c !== d.el && !SKIP_TAGS.has(c.tagName) && !c.hasAttribute('data-design-ui'))
        const t = sibs.find(c => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }) ?? null
        d.target = t; setDropRect(t ? t.getBoundingClientRect() : null)
        setSel(d.el)
      }
    }
    const up = (e: PointerEvent) => {
      const d = drag.current; drag.current = null; setDropRect(null)
      if (!d || ui(e.target) && !d.on) return
      if (d.on && d.target) reorder(d.el, d.target)
      else if (!d.on) { setSel(d.el); setTab('element') }
    }
    const opts = { capture: true } as const
    ;(['click', 'dblclick', 'submit', 'mousedown', 'mouseup', 'auxclick', 'contextmenu'] as const).forEach(t => document.addEventListener(t, block, opts))
    document.addEventListener('pointerdown', down, opts); document.addEventListener('pointermove', move, opts); document.addEventListener('pointerup', up, opts)
    return () => {
      ;(['click', 'dblclick', 'submit', 'mousedown', 'mouseup', 'auxclick', 'contextmenu'] as const).forEach(t => document.removeEventListener(t, block, opts))
      document.removeEventListener('pointerdown', down, opts); document.removeEventListener('pointermove', move, opts); document.removeEventListener('pointerup', up, opts)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, path])

  function reorder(el: Element, target: Element) {
    const parent = el.parentElement; if (!parent) return
    const sibs = [...parent.children].filter(c => !SKIP_TAGS.has(c.tagName) && !c.hasAttribute('data-design-ui'))
      .sort((a, b) => (parseInt(getComputedStyle(a).order) || 0) - (parseInt(getComputedStyle(b).order) || 0))
    const from = sibs.indexOf(el), to = sibs.indexOf(target)
    if (from < 0 || to < 0 || from === to) return
    sibs.splice(from, 1); sibs.splice(to, 0, el)
    const display = getComputedStyle(parent).display
    patch(d => {
      sibs.forEach((c, i) => setRule(d, path, cssPath(c), { order: String(i) }))
      if (display === 'block') setRule(d, path, cssPath(parent), { display: 'flex', 'flex-direction': 'column' })
      return d
    })
    toast('Moved. Drag again to keep rearranging.')
  }

  // which rule does the current scope edit?
  const target = (() => {
    if (!sel) return null
    if (scope === 'one') return { route: path, sel: cssPath(sel) }
    const s = likeSel(sel)
    return s ? { route: scope === 'like' ? path : '*', sel: s } : { route: path, sel: cssPath(sel) }
  })()
  const rule = target ? getRule(design, target.route, target.sel) : {}
  const cs = sel && sel.isConnected ? getComputedStyle(sel) : null
  const set = (props: Record<string, string>) => { if (target) patch(d => setRule(d, target.route, target.sel, props)) }
  const val = (prop: string, fallback: string) => rule[prop] ?? fallback

  async function save() {
    setSaving(true)
    const r = await useDesign.getState().save()
    setSaving(false)
    toast(r.ok ? 'Saved. Everyone now sees this design.' : (r.error || 'Could not save'), r.ok ? 'success' : 'error')
  }

  if (!isOwner || inAdmin || (typeof window !== 'undefined' && window.self !== window.top)) return null
  const sCls = sel?.className && typeof sel.className === 'string' ? sel.className.split(' ').filter(Boolean).slice(0, 3).join('.') : ''
  const leaf = sel ? isLeaf(sel) : false
  const textRec = sel ? design.texts.find(t => t.sel === cssPath(sel) && (t.route === path)) : undefined
  const setText = (text: string) => { if (!sel) return; const s = cssPath(sel); patch(d => { const i = d.texts.findIndex(t => t.sel === s && t.route === path); if (i >= 0) d.texts[i].text = text; else d.texts.push({ sel: s, route: path, text }); return d }); sel.textContent = text }
  const resetEl = () => { if (!target) return; patch(d => { d.rules = d.rules.filter(r => !(r.route === target.route && r.sel === target.sel)); return d }); bump(n => n + 1) }
  const parentOf = () => { const p = sel?.parentElement; if (p && p !== document.body) setSel(p) }

  return (
    <div data-design-ui>
      {!editing && (
        <button data-design-ui className="ds-fab" onClick={() => useDesign.getState().setEditing(true)} aria-label="Open the design editor">✎ Design</button>
      )}
      {active && (
        <>
          {hover && !drag.current?.on && <div data-design-ui className="ds-box hov" style={{ left: hover.left, top: hover.top, width: hover.width, height: hover.height }} />}
          {selRect && <div data-design-ui className="ds-box sel" style={{ left: selRect.left, top: selRect.top, width: selRect.width, height: selRect.height }}><span>{sel?.tagName.toLowerCase()}{sCls && '.' + sCls}</span></div>}
          {dropRect && <div data-design-ui className="ds-box drop" style={{ left: dropRect.left, top: dropRect.top, width: dropRect.width, height: dropRect.height }} />}
          <aside data-design-ui className="ds-panel" aria-label="Design editor">
            <header>
              <b>Design editor</b>
              <span className="ds-actions">
                <button className="ds-btn primary" onClick={save} disabled={saving || !dirty}>{saving ? 'Saving…' : dirty ? 'Save for everyone' : 'Saved'}</button>
                <button className="ds-btn ghost" onClick={() => { useDesign.getState().setEditing(false) }}>Done</button>
              </span>
            </header>
            <nav className="ds-tabs">
              {(['element', 'site', 'pages'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'element' ? 'This element' : t === 'site' ? 'Whole site' : 'Pages'}</button>)}
            </nav>
            <div className="ds-body">
              {tab === 'site' && <GlobalControls />}
              {tab === 'pages' && (
                <div className="ds-sec">
                  <p className="ds-note">Open any page and keep editing it. Changes stay on this device until you press Save.</p>
                  <div className="ds-pages">{PAGES.map(([l, h]) => <button key={h} className={`ds-btn ${path === h ? 'primary' : 'ghost'}`} onClick={() => router.push(h)}>{l}</button>)}</div>
                  <a className="ds-btn ghost" href="/admin/design" style={{ marginTop: 10 }}>Open Design Studio (photos, reset)</a>
                </div>
              )}
              {tab === 'element' && !sel && (
                <div className="ds-sec"><p className="ds-note"><b>Click anything</b> on the page to edit it: a card, a heading, a button, a photo banner. <b>Drag</b> an element onto its neighbour to swap their places.</p></div>
              )}
              {tab === 'element' && sel && cs && target && (
                <div className="ds-sec">
                  <div className="ds-picked"><code>{sel.tagName.toLowerCase()}{sCls && '.' + sCls}</code><button className="ds-btn ghost" onClick={parentOf}>Select parent ▲</button></div>
                  <Row label="Apply to">
                    <select className="ds-in" value={scope} onChange={e => setScope(e.target.value as typeof scope)}>
                      <option value="one">Only this element</option>
                      <option value="like" disabled={!likeSel(sel)}>All like it, this page</option>
                      <option value="likeAll" disabled={!likeSel(sel)}>All like it, everywhere</option>
                    </select>
                  </Row>
                  {leaf && <Row label="Text"><textarea className="ds-in" rows={3} defaultValue={textRec?.text ?? sel.textContent ?? ''} key={cssPath(sel)} onBlur={e => setText(e.target.value)} /></Row>}

                  <h4>Colour</h4>
                  <Row label="Text colour"><Color value={val('color', cs.color)} onChange={h => set({ color: h })} /></Row>
                  <Row label="Background"><Color value={val('background-color', cs.backgroundColor)} onChange={h => set({ 'background-color': rgba(h, parseFloat(rule['background-color']?.split(',')[3] ?? '1') || 1) })} /></Row>
                  <Row label="Background opacity"><Slider value={parseFloat(rule['background-color']?.split(',')[3] ?? '1') || 1} min={0} max={1} step={0.05} onChange={n => set({ 'background-color': rgba(toHex(val('background-color', cs.backgroundColor)), n) })} /></Row>
                  <Row label="Background photo"><span className="ds-inline"><ImagePick label="Upload photo" onUrl={u => set({ 'background-image': `linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)), url(${u})`, 'background-size': 'cover', 'background-position': 'center' })} />
                    <button className="ds-btn ghost" onClick={() => set({ 'background-image': '', 'background-size': '', 'background-position': '' })}>Remove</button></span></Row>
                  <Row label="Whole element opacity"><Slider value={parseFloat(val('opacity', cs.opacity))} min={0} max={1} step={0.05} onChange={n => set({ opacity: String(n) })} /></Row>

                  <h4>Type</h4>
                  <Row label="Font"><Select value={rule['font-family'] ?? ''} onChange={f => set({ 'font-family': f })} options={FONTS.map(([l, v]) => [l === 'Default (Outfit)' ? 'Keep' : l, v] as [string, string])} /></Row>
                  <Row label="Size"><Slider value={px(val('font-size', cs.fontSize))} min={8} max={120} onChange={n => set({ 'font-size': `${n}px` })} unit="px" /></Row>
                  <Row label="Weight"><Slider value={parseInt(val('font-weight', cs.fontWeight)) || 400} min={300} max={800} step={100} onChange={n => set({ 'font-weight': String(n) })} /></Row>
                  <Row label="Letter spacing"><Slider value={px(val('letter-spacing', cs.letterSpacing))} min={-3} max={12} step={0.5} onChange={n => set({ 'letter-spacing': `${n}px` })} unit="px" /></Row>
                  <Row label="Align"><Select value={rule['text-align'] ?? ''} onChange={a => set({ 'text-align': a })} options={[['Keep', ''], ['Left', 'left'], ['Centre', 'center'], ['Right', 'right']]} /></Row>

                  <h4>Shape &amp; space</h4>
                  <Row label="Corner radius"><Slider value={px(val('border-radius', cs.borderTopLeftRadius))} min={0} max={80} onChange={n => set({ 'border-radius': `${n}px` })} unit="px" /></Row>
                  <Row label="Padding"><Slider value={px(val('padding', cs.paddingTop))} min={0} max={80} onChange={n => set({ padding: `${n}px` })} unit="px" /></Row>
                  <Row label="Glass blur"><Slider value={px((rule['backdrop-filter'] ?? '').replace(/[^0-9.]/g, '') || '0')} min={0} max={50} onChange={n => set({ 'backdrop-filter': n ? `blur(${n}px)` : '', '-webkit-backdrop-filter': n ? `blur(${n}px)` : '' })} unit="px" /></Row>
                  <Row label="Shadow"><Select value={rule['box-shadow'] ?? ''} onChange={s => set({ 'box-shadow': s })} options={SHADOWS} /></Row>
                  <Row label="Width"><Slider value={px(val('width', cs.width))} min={40} max={1600} step={4} onChange={n => set({ width: `${n}px` })} unit="px" /></Row>
                  <Row label="Min height"><Slider value={px(val('min-height', cs.minHeight))} min={0} max={900} step={4} onChange={n => set({ 'min-height': `${n}px` })} unit="px" /></Row>
                  <Row label="Move sideways"><Slider value={px((rule['translate'] ?? '0px').split(' ')[0])} min={-300} max={300} onChange={n => set({ translate: `${n}px ${(rule['translate'] ?? '0px 0px').split(' ')[1] ?? '0px'}` })} unit="px" /></Row>
                  <Row label="Move up / down"><Slider value={px((rule['translate'] ?? '0px 0px').split(' ')[1] ?? '0')} min={-300} max={300} onChange={n => set({ translate: `${(rule['translate'] ?? '0px').split(' ')[0]} ${n}px` })} unit="px" /></Row>

                  <div className="ds-foot">
                    <button className="ds-btn ghost" onClick={() => set({ display: rule['display'] === 'none' ? '' : 'none' })}>{rule['display'] === 'none' ? 'Show it again' : 'Hide it'}</button>
                    <button className="ds-btn ghost" onClick={resetEl}>Reset this element</button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  )
}
export type { Design }
