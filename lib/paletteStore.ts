import { put, list, del } from '@vercel/blob'
import type { Pal } from './palette'

export interface AutoPalette extends Pal { sig: string; at: string; count: number; hues: number[]; source: 'instagram' }
export interface StoredPalette {
  mode: 'auto' | 'custom' | 'default'      // auto = follow the Instagram grid, custom = the user's own, default = the profile's built-in colours
  auto?: AutoPalette
  custom?: Pal
  updatedAt?: string
}
export const EMPTY_PALETTE: StoredPalette = { mode: 'auto' }

// Its own folder, never shared with app state, feed or direction.
const prefix = (id: string) => `palette/p-${id}/palette`
export async function readPalette(id: string): Promise<StoredPalette> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return EMPTY_PALETTE
  const { blobs } = await list({ prefix: prefix(id) })
  if (!blobs.length) return EMPTY_PALETTE
  const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
  const d = await (await fetch(newest.url, { cache: 'no-store' })).json()
  return { ...EMPTY_PALETTE, ...d }
}
export async function writePalette(id: string, d: StoredPalette): Promise<StoredPalette> {
  const next = { ...d, updatedAt: new Date().toISOString() }
  const w = await put(`${prefix(id)}.json`, JSON.stringify(next), { access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0 })
  try { const { blobs } = await list({ prefix: prefix(id) }); await Promise.all(blobs.filter(b => b.url !== w.url).map(b => del(b.url).catch(() => {}))) } catch { /* best effort */ }
  return next
}
