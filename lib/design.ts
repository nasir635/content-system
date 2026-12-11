'use client'
import { create } from 'zustand'

/** Everything the Design Studio can change. Saved as one JSON document in cloud storage. */
export interface DesignRule { sel: string; route: string; props: Record<string, string> }
export interface DesignText { sel: string; route: string; text: string }
export interface Design {
  v: 1
  vars: Record<string, string>
  rules: DesignRule[]
  texts: DesignText[]
  images: Record<string, string>
}
export const EMPTY_DESIGN: Design = { v: 1, vars: {}, rules: [], texts: [], images: {} }

export const ALLOWED_PROPS = [
  'color', 'background-color', 'background-image', 'background', 'background-size', 'background-position', 'opacity', 'font-size', 'font-weight', 'font-family',
  'font-style', 'letter-spacing', 'line-height', 'text-align', 'text-transform', 'border-radius', 'border', 'border-color', 'border-width', 'padding', 'margin',
  'width', 'height', 'min-height', 'max-width', 'order', 'display', 'flex-direction', 'translate', 'box-shadow', 'backdrop-filter', '-webkit-backdrop-filter',
  'filter', 'gap', 'overflow', 'visibility',
]
const okProp = (p: string) => ALLOWED_PROPS.includes(p)
// Strip anything that could break out of a CSS declaration or a <style> element.
const clean = (v: string) => String(v).replace(/[<>{}\\]/g, '').replace(/;(?![^(]*\))/g, '').slice(0, 600)
const okSel = (s: string) => typeof s === 'string' && s.length < 900 && !/[{}<>;\\]/.test(s)

export function sanitize(d: unknown): Design {
  const x = (d && typeof d === 'object' ? d : {}) as Partial<Design>
  const vars: Record<string, string> = {}
  Object.entries(x.vars ?? {}).forEach(([k, v]) => { if (/^--[a-z0-9-]{1,40}$/.test(k)) vars[k] = clean(v) })
  const rules = (x.rules ?? []).filter(r => r && okSel(r.sel) && typeof r.route === 'string').slice(0, 600).map(r => ({
    sel: r.sel, route: r.route.slice(0, 120),
    props: Object.fromEntries(Object.entries(r.props ?? {}).filter(([p]) => okProp(p)).map(([p, v]) => [p, clean(v)])),
  }))
  const texts = (x.texts ?? []).filter(t => t && okSel(t.sel)).slice(0, 300).map(t => ({ sel: t.sel, route: String(t.route).slice(0, 120), text: String(t.text).slice(0, 2000) }))
  const images: Record<string, string> = {}
  Object.entries(x.images ?? {}).forEach(([k, v]) => { if (/^[a-z0-9-]{1,40}$/.test(k) && /^(https:\/\/|\/img\/)/.test(v)) images[k] = v.slice(0, 600) })
  return { v: 1, vars, rules, texts, images }
}

// photo names behind the grid-card side strips (see --ph-N in globals.css)
const PH = ['shooting', 'references', 'moodboard', 'scripts', 'planner', 'strategy', 'connections', 'categories', 'checks', 'overview']

export function buildCss(d: Design): string {
  const out: string[] = []
  const vars = { ...d.vars }
  PH.forEach((n, i) => { if (d.images[n]) vars[`--ph-${i}`] = `url(${d.images[n]})` })
  const v = Object.entries(vars).map(([k, val]) => `${k}:${val};`).join('')
  if (v) out.push(`:root{${v}}`)
  for (const r of d.rules) {
    const body = Object.entries(r.props).filter(([p, val]) => okProp(p) && val !== '').map(([p, val]) => `${p}:${val} !important;`).join('')
    if (!body) continue
    out.push(`${r.route === '*' ? '' : `html[data-route="${r.route}"] `}${r.sel}{${body}}`)
  }
  return out.join('\n')
}

interface DesignState {
  design: Design
  loaded: boolean
  dirty: boolean
  editing: boolean
  rev: number
  set: (d: Design, dirty?: boolean) => void
  patch: (fn: (d: Design) => Design) => void
  setEditing: (b: boolean) => void
  load: () => Promise<void>
  save: () => Promise<{ ok: boolean; error?: string }>
}

const LS = 'cos-design-v1'
export const useDesign = create<DesignState>()((set, get) => ({
  design: EMPTY_DESIGN, loaded: false, dirty: false, editing: false, rev: 0,
  set: (design, dirty = true) => set(s => ({ design, dirty, rev: s.rev + 1 })),
  patch: fn => { const d = fn(structuredClone(get().design)); set(s => ({ design: d, dirty: true, rev: s.rev + 1 })) },
  setEditing: editing => set({ editing }),
  async load() {
    try {
      const cached = localStorage.getItem(LS)
      if (cached) set(s => ({ design: sanitize(JSON.parse(cached)), rev: s.rev + 1 }))
    } catch { /* ignore */ }
    try {
      const r = await fetch('/api/design', { cache: 'no-store' })
      const j = await r.json()
      if (j && j.design) {
        const d = sanitize(j.design)
        try { localStorage.setItem(LS, JSON.stringify(d)) } catch { /* ignore */ }
        set(s => ({ design: d, loaded: true, dirty: false, rev: s.rev + 1 }))
        return
      }
    } catch { /* offline */ }
    set({ loaded: true })
  },
  async save() {
    const d = get().design
    try { localStorage.setItem(LS, JSON.stringify(d)) } catch { /* ignore */ }
    try {
      const r = await fetch('/api/design', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) return { ok: false, error: j.error || `Save failed (${r.status})` }
      set({ dirty: false })
      return { ok: true }
    } catch { return { ok: false, error: 'Network error' } }
  },
}))

/** Replace or add the rule for (route, selector) with the given props; empty value removes a prop. */
export function setRule(d: Design, route: string, sel: string, props: Record<string, string>): Design {
  const i = d.rules.findIndex(r => r.route === route && r.sel === sel)
  const merged = { ...(i >= 0 ? d.rules[i].props : {}), ...props }
  Object.keys(merged).forEach(k => { if (merged[k] === '') delete merged[k] })
  if (i >= 0) { if (Object.keys(merged).length) d.rules[i] = { ...d.rules[i], props: merged }; else d.rules.splice(i, 1) }
  else if (Object.keys(merged).length) d.rules.push({ sel, route, props: merged })
  return d
}
export const getRule = (d: Design, route: string, sel: string) => d.rules.find(r => r.route === route && r.sel === sel)?.props ?? {}
