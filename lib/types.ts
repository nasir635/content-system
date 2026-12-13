// ── CONTENT CATEGORIES ───────────────────────────────────────
// User-defined content categories (formerly "streamlines"). Each holds the
// rules and shot guidance for that kind of content. Scripts are tagged with a
// category by name; the script count per category is derived, not stored.
export interface Category {
  id: string
  name: string
  description: string
  rules: string
  shotTypes: string
  color: string
  createdAt: string
  updatedAt?: string
}

export const CATEGORY_COLORS = [
  '#2F4156', // navy
  '#567C8D', // teal
  '#9A7BB0', // violet
  '#CC785C', // clay
  '#7FA37E', // sage
  '#C2A14D', // ochre
  '#6E94A6', // steel
  '#B5836B', // terracotta
]

// ── INSPIRATIONS ─────────────────────────────────────────────
export interface Inspiration {
  id: string
  url: string
  title?: string
  howToUse: string
  category: string
  tags: string[]
  coverImage?: string
  screenshots: InspirationScreenshot[]
  createdAt: string
  updatedAt?: string
}

export interface InspirationScreenshot {
  id: string
  imageUrl: string
  title?: string
  note?: string
  savedToRefs: boolean
  refId?: string
}

// ── SCRIPTS ──────────────────────────────────────────────────
export interface ScriptComment {
  id: string
  text: string
  createdAt: string
}

export interface Script {
  id: string
  title: string
  category: string
  status: 'draft' | 'ready' | 'shot'
  shootCard?: string       // id of the shooting-brief card (question) this script belongs to
  content: string
  coverImage?: string
  coverPosition?: number   // vertical focal point 0–100 (%) for the cover crop
  lineSpacing?: number     // document-wide line spacing (e.g. 1.35, 1.6, 1.9)
  visualRefs: VisualRef[]
  music: MusicEntry[]
  comments?: ScriptComment[]
  inspirationId?: string
  createdAt: string
  updatedAt: string
}

export interface VisualRef {
  id: string
  referenceId?: string
  imageUrl: string
  title?: string
  timestamp: string
  note: string
}

export interface MusicEntry {
  id: string
  title: string
  artist?: string
  type: 'bgm' | 'sfx' | 'transition'
  timestamp?: string
  note?: string
  audioUrl?: string
}

// ── CONTENT PLANNER ──────────────────────────────────────────
export interface PlanEntry {
  id: string
  date: string          // 'YYYY-MM-DD'
  categoryId: string
  title: string
  note?: string
  scriptId?: string
  status: 'planned' | 'posted'
  createdAt: string
  updatedAt?: string
}

// ── REFERENCES ───────────────────────────────────────────────
export interface Reference {
  id: string
  title: string
  imageUrl: string
  note: string
  category: string
  tags: string[]
  sourceUrl?: string
  source?: 'manual' | 'inspiration'
  inspirationId?: string
  createdAt: string
  updatedAt?: string
}

// ── WORKSPACE SETTINGS (editable branding) ───────────────────
export interface AppSettings {
  portalName: string
  ownerName: string
}

export const DEFAULT_SETTINGS: AppSettings = {
  portalName: 'Content OS',
  ownerName: '',
}

// ── DAILY: TIMETABLE + TO-DOS ────────────────────────────────
export interface TimeBlock {
  id: string
  date: string          // 'YYYY-MM-DD'
  start: string         // 'HH:MM' (may be empty until set)
  end?: string
  title: string
  done: boolean
  createdAt: string
}

export interface TodoItem {
  id: string
  text: string
  done: boolean
  createdAt: string
}

// ── PERSISTED APP STATE (cloud sync payload) ─────────────────
export interface AppData {
  inspirations: Inspiration[]
  scripts: Script[]
  categories: Category[]
  references: Reference[]
  plans: PlanEntry[]
  timeBlocks: TimeBlock[]
  todos: TodoItem[]
  settings: AppSettings
  // ── per-profile ecosystem (added) ──
  connections: Connection[]
  metrics: MetricSnapshot[]        // manually logged snapshots
  posts: PostRecord[]              // manually logged posts
  research: ResearchItem[]         // manually added ideas
  researchState: Record<string, ResearchStatus>
  days: DayCell[]                  // blocked calendar
  shoots: ShootItem[]
  shootBrief: Record<string, string>
  postSlots: PostSlot[]
  postTemplate: TemplateSlot[]
  checkRuns: CheckRun[]
  moodboards: MoodBoard[]
  moodItems: MoodItem[]
  legacyImported?: boolean
}

// ── PLATFORMS & CONNECTIONS ──────────────────────────────────
export type Platform = 'instagram' | 'tiktok' | 'pinterest' | 'facebook'
export const PLATFORMS: { id: Platform; label: string; short: string }[] = [
  { id: 'instagram', label: 'Instagram', short: 'IG' },
  { id: 'tiktok',    label: 'TikTok',    short: 'TT' },
  { id: 'pinterest', label: 'Pinterest', short: 'PN' },
  { id: 'facebook',  label: 'Facebook',  short: 'FB' },
]

export interface Connection {
  platform: Platform
  handle: string
  url: string
  note?: string
}

// Everything an Instagram/TikTok/etc. dashboard offers, all optional.
export interface MetricSnapshot {
  id: string
  platform: Platform
  date: string            // YYYY-MM-DD
  followers?: number
  following?: number
  posts?: number
  reach?: number
  views?: number
  impressions?: number
  profileVisits?: number
  accountsEngaged?: number
  interactions?: number
  likes?: number
  comments?: number
  shares?: number
  saves?: number
  newFollowers?: number
  unfollows?: number
  websiteClicks?: number
  source?: string
}

export interface PostRecord {
  id: string
  platform: Platform
  url: string
  caption: string
  type: string            // reel | carousel | image | video | pin | story
  postedAt: string
  thumbnail?: string
  views?: number
  reach?: number
  likes?: number
  comments?: number
  shares?: number
  saves?: number
  avgWatchSec?: number
  durationSec?: number
  source?: string
}

export type ResearchType = 'hook' | 'topic' | 'script' | 'arc' | 'viral'
export type ResearchStatus = 'new' | 'saved' | 'used' | 'dismissed'
// A "no-shoot" content idea: built from stock footage or text, no filming. Written by the daily research.
export interface TipData {
  format: string                                   // e.g. "Text over stock B-roll", "Quote carousel", "Reshare with commentary"
  concept: string                                  // one line: what the post is
  why: string                                      // why it works, citing the viral reference
  refUrl?: string; refStats?: string; refHandle?: string   // the viral video this is modelled on
  stock?: { label: string; url: string }[]         // footage / image picks (real pages)
  overlay?: string[]                               // text lines to put on screen, in order
  music?: { name: string; url: string; licence?: string }[]
  steps?: string[]                                 // how to build it in a phone editor
  durationSec?: number
  caption?: string
}

export interface ResearchItem {
  id: string
  date: string            // YYYY-MM-DD batch
  type: ResearchType
  title: string
  body: string
  sourceUrl?: string
  sourceHandle?: string
  videoUrl?: string
  stats?: string
  platform?: Platform
  manual?: boolean
  tip?: TipData           // present on daily no-shoot tips
  category?: string       // which content category of the profile this idea serves ("General" = overall identity)
}

// ── CALENDAR / SHOOTING / POSTING ────────────────────────────
export interface DayTask { id: string; text: string; done: boolean }
export interface DayCell { date: string; goal: string; tasks: DayTask[] }

export interface ShootItem {
  id: string
  title: string
  details: string
  location?: string
  weekday?: number        // 0-6 (Sun-6) recurring shoot day
  date?: string           // specific date
  prep: string
  afterShoot: string
  status: 'todo' | 'prepped' | 'shot'
  scriptId?: string
  createdAt: string
}

export interface PostSlot {
  id: string
  date: string
  time?: string
  platform: Platform
  format: string          // reel | carousel | story | video | pin | photo
  title: string
  caption?: string
  scriptId?: string
  status: 'idea' | 'scheduled' | 'posted'
}
export interface TemplateSlot { id: string; weekday: number; time?: string; platform: Platform; format: string; title: string }

// ── CHECKLIST RUNS (before script / before post / after post) ─
export type CheckPhase = 'before-script' | 'before-post' | 'after-post'
export interface RefRow { id: string; url: string; format: string; visual: string; spoken: string; text: string }
export interface CheckRun {
  id: string
  phase: CheckPhase
  title: string
  scriptId?: string
  postId?: string
  ticks: Record<string, boolean>
  notes: Record<string, string>
  values: Record<string, string>
  refs?: RefRow[]
  createdAt: string
  updatedAt: string
}

// ── MOODBOARD ────────────────────────────────────────────────
export interface MoodBoard { id: string; name: string; source: 'pinterest' | 'cosmos' | 'other'; url: string; image?: string; description?: string }
export interface MoodItem { id: string; boardId?: string; kind: 'image' | 'link'; url: string; image?: string; title?: string; source?: string }

// ── SERVER FEED (read-only, fetched/ingested) ────────────────
export interface FeedData {
  metrics: MetricSnapshot[]
  posts: PostRecord[]
  research: ResearchItem[]
  updatedAt?: string
}

