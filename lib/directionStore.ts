import { put, list, del } from '@vercel/blob'
import { EMPTY_DIRECTION, type Direction } from './direction'

// Its own folder (never shares a prefix with the app state or the feed).
const prefix = (id: string) => `direction/p-${id}/direction`
export const directionConfigured = () => !!process.env.BLOB_READ_WRITE_TOKEN

export async function readDirection(id: string): Promise<Direction> {
  if (!directionConfigured()) return EMPTY_DIRECTION
  const { blobs } = await list({ prefix: prefix(id) })
  if (!blobs.length) return EMPTY_DIRECTION
  const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
  const d = await (await fetch(newest.url, { cache: 'no-store' })).json()
  return { ...EMPTY_DIRECTION, ...d, history: Array.isArray(d.history) ? d.history : [] }
}

export async function writeDirection(id: string, d: Direction): Promise<Direction> {
  const next = { ...d, updatedAt: new Date().toISOString() }
  const written = await put(`${prefix(id)}.json`, JSON.stringify(next), { access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0 })
  try {
    const { blobs } = await list({ prefix: prefix(id) })
    await Promise.all(blobs.filter(b => b.url !== written.url).map(b => del(b.url).catch(() => {})))
  } catch { /* best effort */ }
  return next
}
