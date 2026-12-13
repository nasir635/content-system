import { put, list, del } from '@vercel/blob'
import type { FeedData, MetricSnapshot, PostRecord, ResearchItem } from './types'
import { isMillionViral } from './viral'

// Server-written data (API syncs, ingests from the daily research task) lives in
// its own blob so it can never be clobbered by the browser's whole-state saves.
const prefix = (id: string) => `app-state/p-${id}/feed`

export const EMPTY: FeedData = { metrics: [], posts: [], research: [] }
export const blobConfigured = () => !!process.env.BLOB_READ_WRITE_TOKEN

export async function readFeed(id: string): Promise<FeedData> {
  if (!blobConfigured()) return EMPTY
  const { blobs } = await list({ prefix: prefix(id) })
  if (!blobs.length) return EMPTY
  const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
  const res = await fetch(newest.url, { cache: 'no-store' })
  const d = await res.json()
  return { metrics: d.metrics ?? [], posts: d.posts ?? [], research: d.research ?? [], updatedAt: d.updatedAt }
}

async function writeFeed(id: string, feed: FeedData) {
  const written = await put(`${prefix(id)}.json`, JSON.stringify({ ...feed, updatedAt: new Date().toISOString() }), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0,
  })
  try {
    const { blobs } = await list({ prefix: prefix(id) })
    await Promise.all(blobs.filter(b => b.url !== written.url).map(b => del(b.url).catch(() => {})))
  } catch { /* best effort */ }
}

const dedupe = <T,>(items: T[], key: (x: T) => string) => {
  const m = new Map<string, T>()
  items.forEach(x => m.set(key(x), x))
  return [...m.values()]
}

/** Merge new data into the profile's feed. Newer rows replace older ones by key. */
export async function mergeFeed(id: string, inc: Partial<FeedData>): Promise<FeedData> {
  const cur = await readFeed(id)
  const metrics = dedupe<MetricSnapshot>([...cur.metrics, ...(inc.metrics ?? [])], m => `${m.platform}|${m.date}`)
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-400)
  const posts = dedupe<PostRecord>([...cur.posts, ...(inc.posts ?? [])], p => `${p.platform}|${p.id}`)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, 300)
  const all = dedupe<ResearchItem>([...cur.research, ...(inc.research ?? [])], r => r.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  // Million-view viral examples are never trimmed, so the viral shelf only grows.
  const research = [...all.filter(isMillionViral), ...all.filter(r => !isMillionViral(r)).slice(0, 600)]
    .sort((a, b) => b.date.localeCompare(a.date))
  const next = { metrics, posts, research }
  await writeFeed(id, next)
  return next
}

export const validProfile = (id: string | null) => !!id && /^[a-z0-9-]{1,40}$/.test(id)
