import { put, list, del } from '@vercel/blob'

// The Instagram handle a profile is attached to, plus the state of its data pipeline. Kept server-side so the backend
// (scheduled sync, research, palette) can act on it without the browser being open.
export interface HandleRec {
  handle: string
  platform: 'instagram'
  setAt: string
  status: 'queued' | 'syncing' | 'synced' | 'error'
  syncRequestedAt?: string      // set by the Sync now button / on attach
  lastSyncAt?: string
  lastNote?: string
  source?: 'account' | 'public'  // account = first-party analytics, public = public profile data
  followers?: number
}
const prefix = (id: string) => `handles/p-${id}/handle`
export const cleanHandle = (h: unknown) => String(h ?? '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').slice(0, 30)
export const validHandle = (h: string) => /^[A-Za-z0-9._]{1,30}$/.test(h)

export async function readHandle(id: string): Promise<HandleRec | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null
  const { blobs } = await list({ prefix: prefix(id) })
  if (!blobs.length) return null
  const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
  return await (await fetch(newest.url, { cache: 'no-store' })).json()
}
export async function writeHandle(id: string, d: HandleRec): Promise<HandleRec> {
  const w = await put(`${prefix(id)}.json`, JSON.stringify(d), { access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0 })
  try { const { blobs } = await list({ prefix: prefix(id) }); await Promise.all(blobs.filter(b => b.url !== w.url).map(b => del(b.url).catch(() => {}))) } catch { /* best effort */ }
  return d
}

/** The Instagram handle saved on the profile itself (Connections page), read straight from its saved state. */
export async function readStateHandle(id: string): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return ''
  try {
    const { blobs } = await list({ prefix: `app-state/p-${id}/state` })
    if (!blobs.length) return ''
    const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
    const d = await (await fetch(newest.url, { cache: 'no-store' })).json()
    const c = (Array.isArray(d?.connections) ? d.connections : []).find((x: { platform?: string }) => x?.platform === 'instagram')
    const h = cleanHandle(c?.handle)
    return validHandle(h) ? h : ''
  } catch { return '' }
}
