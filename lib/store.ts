import { create } from 'zustand'
import { v4 as uuid } from 'uuid'
import type { Script, Category, Reference, Inspiration, PlanEntry, TimeBlock, TodoItem, AppData, AppSettings, FeedData } from './types'
import { DEFAULT_SETTINGS } from './types'
import { getProfile, seedCategories, DEMO_ID } from './profiles'
import { demoFeed, demoDays } from './demo'

const SEED_DATE = '2026-01-01T00:00:00.000Z'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-faasle-bts', name: 'Faasle BTS', description: 'Behind-the-scenes of building Faasle.', rules: '', shotTypes: '', color: '#2F4156', createdAt: SEED_DATE },
  { id: 'cat-culture',    name: 'Culture',    description: '', rules: '', shotTypes: '', color: '#567C8D', createdAt: SEED_DATE },
  { id: 'cat-art',        name: 'Art',        description: '', rules: '', shotTypes: '', color: '#9A7BB0', createdAt: SEED_DATE },
  { id: 'cat-claude',     name: 'Claude',     description: '', rules: '', shotTypes: '', color: '#CC785C', createdAt: SEED_DATE },
  { id: 'cat-lifestyle',  name: 'Lifestyle',  description: '', rules: '', shotTypes: '', color: '#7FA37E', createdAt: SEED_DATE },
]

interface AppState extends AppData {
  profileId: string | null
  loaded: boolean
  syncing: boolean
  cloud: boolean
  feed: FeedData

  hydrate: () => Promise<void>
  switchProfile: (id: string | null) => Promise<void>
  loadFeed: () => Promise<void>
  /** Generic updater for the per-profile collections added by the ecosystem pages. */
  patch: (fn: (d: AppData) => Partial<AppData>) => void
  importLegacy: () => Promise<number>

  addInspiration:    (i: Inspiration) => void
  updateInspiration: (id: string, i: Partial<Inspiration>) => void
  deleteInspiration: (id: string) => void

  addScript:    (s: Script) => void
  updateScript: (id: string, s: Partial<Script>) => void
  deleteScript: (id: string) => void

  addCategory:    (c: Category) => void
  updateCategory: (id: string, c: Partial<Category>) => void
  deleteCategory: (id: string) => void

  addReference:    (r: Reference) => void
  updateReference: (id: string, r: Partial<Reference>) => void
  deleteReference: (id: string) => void

  addPlan:    (p: PlanEntry) => void
  updatePlan: (id: string, p: Partial<PlanEntry>) => void
  deletePlan: (id: string) => void

  addTimeBlock:    (b: TimeBlock) => void
  updateTimeBlock: (id: string, b: Partial<TimeBlock>) => void
  deleteTimeBlock: (id: string) => void

  addTodo:    (t: TodoItem) => void
  updateTodo: (id: string, t: Partial<TodoItem>) => void
  deleteTodo: (id: string) => void

  updateSettings: (s: Partial<AppSettings>) => void
}

const LEGACY_LS_KEY = 'content-system-store'
const ACTIVE_KEY = 'cos-active-profile'
const lsKey = (id: string) => `content-system-store:${id}`
const EMPTY_FEED: FeedData = { metrics: [], posts: [], research: [] }
let loadSeq = 0

function snapshot(s: AppState): AppData {
  return {
    inspirations: s.inspirations,
    scripts:      s.scripts,
    categories:   s.categories,
    references:   s.references,
    plans:        s.plans,
    timeBlocks:   s.timeBlocks,
    todos:        s.todos,
    settings:     s.settings,
    connections:  s.connections,
    metrics:      s.metrics,
    posts:        s.posts,
    research:     s.research,
    researchState: s.researchState,
    days:         s.days,
    shoots:       s.shoots,
    shootBrief:   s.shootBrief,
    postSlots:    s.postSlots,
    postTemplate: s.postTemplate,
    checkRuns:    s.checkRuns,
    moodboards:   s.moodboards,
    moodItems:    s.moodItems,
    legacyImported: s.legacyImported,
  }
}

// Has the user created any actual content (categories excluded — they're seeded)?
function hasContent(d: Partial<AppData> | null | undefined) {
  if (!d) return false
  return !!(d.inspirations?.length || d.scripts?.length || d.references?.length || d.plans?.length)
}

// Normalise any stored payload (incl. older "streamlines" shape) into AppData.
function normalize(d: any, profileId?: string | null): AppData { // eslint-disable-line @typescript-eslint/no-explicit-any
  const prof = getProfile(profileId)
  const fresh = !d
  let categories: Category[] = Array.isArray(d?.categories) ? d.categories : []
  if (!categories.length && Array.isArray(d?.streamlines) && d.streamlines.length) {
    categories = d.streamlines.map((s: any, i: number) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      id: s.id ?? `cat-${i}`,
      name: s.name ?? 'Untitled',
      description: s.description ?? '',
      rules: s.scriptRules ?? s.voiceRules ?? '',
      shotTypes: s.contentStyle ?? '',
      color: DEFAULT_CATEGORIES[i % DEFAULT_CATEGORIES.length].color,
      createdAt: s.createdAt ?? SEED_DATE,
    }))
  }
  if (!categories.length) categories = prof ? seedCategories(prof) : DEFAULT_CATEGORIES
  const arr = (k: string) => (Array.isArray(d?.[k]) ? d[k] : [])
  return {
    connections:  Array.isArray(d?.connections) ? d.connections : (prof?.connections ?? []),
    metrics: arr('metrics'), posts: arr('posts'), research: arr('research'),
    researchState: d?.researchState ?? {},
    days: arr('days'),
    shoots: Array.isArray(d?.shoots) ? d.shoots : (fresh ? (prof?.shoots ?? []).map(x => ({ ...x, id: uuid(), createdAt: new Date().toISOString() })) : []),
    shootBrief: d?.shootBrief ?? {},
    postSlots: arr('postSlots'),
    postTemplate: Array.isArray(d?.postTemplate) ? d.postTemplate : (fresh ? (prof?.template ?? []).map(x => ({ ...x, id: uuid() })) : []),
    checkRuns: arr('checkRuns'),
    moodboards: arr('moodboards'), moodItems: arr('moodItems'),
    legacyImported: !!d?.legacyImported,
    inspirations: Array.isArray(d?.inspirations) ? d.inspirations : [],
    scripts:      Array.isArray(d?.scripts) ? d.scripts : [],
    references:   Array.isArray(d?.references) ? d.references : [],
    plans:        Array.isArray(d?.plans) ? d.plans : [],
    timeBlocks:   Array.isArray(d?.timeBlocks) ? d.timeBlocks : [],
    todos:        Array.isArray(d?.todos) ? d.todos : [],
    categories,
    settings:     { ...DEFAULT_SETTINGS, ...(d?.settings ?? {}) },
  }
}

function readLocal(id: string): AppData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(lsKey(id))
    return raw ? normalize(JSON.parse(raw), id) : null
  } catch { return null }
}

function readLegacyLocal(): AppData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY)
    return raw ? normalize(JSON.parse(raw)) : null
  } catch { return null }
}

function writeLocal(id: string, data: AppData) {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(lsKey(id), JSON.stringify(data)) } catch { /* quota */ }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
let pending: { id: string; data: AppData } | null = null

async function pushToCloud(id: string, data: AppData) {
  if (typeof window === 'undefined') return
  try {
    await fetch(`/api/state?profile=${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  } catch { /* offline — localStorage still holds it */ }
}

export const useStore = create<AppState>()((set, get) => ({
  ...normalize(null, null),
  profileId: null,
  feed: EMPTY_FEED,
  loaded:  false,
  syncing: false,
  cloud:   false,

  hydrate: async () => {
    const id = typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_KEY) : null
    await get().switchProfile(id && getProfile(id) ? id : null)
  },

  switchProfile: async (id) => {
    // Flush any pending save of the profile we are leaving.
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null }
    if (pending) { const p = pending; pending = null; pushToCloud(p.id, p.data) }

    const seq = ++loadSeq
    if (typeof window !== 'undefined') {
      if (id) localStorage.setItem(ACTIVE_KEY, id); else localStorage.removeItem(ACTIVE_KEY)
    }
    const blank = normalize(null, id)
    set({ ...blank, profileId: id, loaded: false, feed: EMPTY_FEED })
    if (!id) { set({ loaded: true }); return }

    // Guest demo: fresh sample data every visit, nothing read from or written to storage.
    if (id === DEMO_ID) {
      set({ ...blank, days: demoDays(), legacyImported: true, profileId: id, loaded: true, cloud: false, feed: demoFeed() })
      return
    }

    const local = readLocal(id)
    if (local) set({ ...local })

    try {
      const res = await fetch(`/api/state?profile=${encodeURIComponent(id)}`, { cache: 'no-store' })
      const { configured, data } = await res.json()
      if (seq !== loadSeq) return
      set({ cloud: !!configured })
      if (data) {
        const norm = normalize(data, id)
        set({ ...norm, loaded: true })
        writeLocal(id, norm)
      } else {
        set({ loaded: true })
      }
    } catch {
      if (seq === loadSeq) set({ loaded: true })
    }
    if (seq === loadSeq) get().loadFeed()
  },

  loadFeed: async () => {
    const id = get().profileId
    if (!id) return
    try {
      const res = await fetch(`/api/feed?profile=${encodeURIComponent(id)}`, { cache: 'no-store' })
      const feed = await res.json()
      if (get().profileId === id && feed && Array.isArray(feed.metrics)) set({ feed })
    } catch { /* offline */ }
  },

  patch: (fn) => set(s => fn(snapshot(s))),

  // Bring the original single-workspace data (pre-profiles) into the active profile.
  importLegacy: async () => {
    let legacy: AppData | null = null
    try {
      const res = await fetch('/api/state', { cache: 'no-store' })
      const j = await res.json()
      if (j?.data) legacy = normalize(j.data)
    } catch { /* ignore */ }
    if (!legacy || !hasContent(legacy)) { const l = readLegacyLocal(); if (l && hasContent(l)) legacy = l }
    if (!legacy) { set({ legacyImported: true }); return 0 }
    const L = legacy
    const mergeById = <T extends { id: string }>(a: T[], b: T[]) => [...a, ...b.filter(x => !a.some(y => y.id === x.id))]
    set(s => ({
      inspirations: mergeById(s.inspirations, L.inspirations),
      scripts: mergeById(s.scripts, L.scripts),
      references: mergeById(s.references, L.references),
      plans: mergeById(s.plans, L.plans),
      timeBlocks: mergeById(s.timeBlocks, L.timeBlocks),
      todos: mergeById(s.todos, L.todos),
      categories: mergeById(s.categories, L.categories),
      legacyImported: true,
    }))
    return L.scripts.length + L.inspirations.length + L.references.length
  },

  addInspiration: (i) => set(s => ({ inspirations: [i, ...s.inspirations] })),
  updateInspiration: (id, i) => set(s => ({
    inspirations: s.inspirations.map(x => x.id === id ? { ...x, ...i } : x),
  })),
  deleteInspiration: (id) => set(s => ({
    inspirations: s.inspirations.filter(x => x.id !== id),
  })),

  addScript: (sc) => set(s => ({ scripts: [sc, ...s.scripts] })),
  updateScript: (id, sc) => set(s => ({
    scripts: s.scripts.map(x => x.id === id ? { ...x, ...sc } : x),
  })),
  deleteScript: (id) => set(s => ({
    scripts: s.scripts.filter(x => x.id !== id),
    plans: s.plans.map(p => p.scriptId === id ? { ...p, scriptId: undefined } : p),
  })),

  addCategory: (c) => set(s => ({ categories: [...s.categories, c] })),
  updateCategory: (id, c) => set(s => ({
    categories: s.categories.map(x => x.id === id ? { ...x, ...c } : x),
  })),
  deleteCategory: (id) => set(s => ({
    categories: s.categories.filter(x => x.id !== id),
    plans: s.plans.filter(p => p.categoryId !== id),
  })),

  addReference: (r) => set(s => ({ references: [r, ...s.references] })),
  updateReference: (id, r) => set(s => ({
    references: s.references.map(x => x.id === id ? { ...x, ...r } : x),
  })),
  deleteReference: (id) => set(s => ({
    references: s.references.filter(x => x.id !== id),
  })),

  addPlan: (p) => set(s => ({ plans: [...s.plans, p] })),
  updatePlan: (id, p) => set(s => ({
    plans: s.plans.map(x => x.id === id ? { ...x, ...p } : x),
  })),
  deletePlan: (id) => set(s => ({
    plans: s.plans.filter(x => x.id !== id),
  })),

  addTimeBlock: (b) => set(s => ({ timeBlocks: [...s.timeBlocks, b] })),
  updateTimeBlock: (id, b) => set(s => ({
    timeBlocks: s.timeBlocks.map(x => x.id === id ? { ...x, ...b } : x),
  })),
  deleteTimeBlock: (id) => set(s => ({
    timeBlocks: s.timeBlocks.filter(x => x.id !== id),
  })),

  addTodo: (t) => set(s => ({ todos: [...s.todos, t] })),
  updateTodo: (id, t) => set(s => ({
    todos: s.todos.map(x => x.id === id ? { ...x, ...t } : x),
  })),
  deleteTodo: (id) => set(s => ({
    todos: s.todos.filter(x => x.id !== id),
  })),

  updateSettings: (patch) => set(s => ({ settings: { ...s.settings, ...patch } })),
}))

// Persist on every change once hydration is done: localStorage immediately,
// cloud debounced.
if (typeof window !== 'undefined') {
  useStore.subscribe((state) => {
    if (!state.loaded || !state.profileId) return
    if (state.profileId === DEMO_ID) return
    const data = snapshot(state)
    const id = state.profileId
    writeLocal(id, data)
    pending = { id, data }
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => { pending = null; pushToCloud(id, data) }, 800)
  })
}
