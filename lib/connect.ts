import { put, list, del } from '@vercel/blob'
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto'

// Per-profile social connections made through "Connect Instagram". Tokens are encrypted (AES-256-GCM,
// key derived from AUTH_SECRET) before they touch storage, so a leaked blob URL reveals nothing.
export interface IgConn { token: string; uid: string; username?: string; expiresAt: number }

const key = () => {
  const s = process.env.AUTH_SECRET
  if (!s) throw new Error('AUTH_SECRET missing')
  return createHash('sha256').update(`conn:${s}`).digest()
}
const prefix = (id: string) => `connections/p-${id}/instagram`

function seal(o: unknown): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv)
  const ct = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')
}
function open<T>(s: string): T | null {
  try {
    const b = Buffer.from(s, 'base64'), d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12))
    d.setAuthTag(b.subarray(12, 28))
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as T
  } catch { return null }
}

export const metaConfigured = () => !!(process.env.META_APP_ID && process.env.META_APP_SECRET)

export async function getIgConn(profile: string): Promise<IgConn | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN || !process.env.AUTH_SECRET) return null
  try {
    const { blobs } = await list({ prefix: prefix(profile) })
    if (!blobs.length) return null
    const newest = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0]
    const txt = await (await fetch(newest.url, { cache: 'no-store' })).text()
    const c = open<IgConn>(txt)
    if (!c) return null
    // Long-lived tokens last ~60 days; renew when under 10 days remain.
    if (metaConfigured() && c.expiresAt - Date.now() < 10 * 864e5) {
      try {
        const r = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.META_APP_ID}&client_secret=${process.env.META_APP_SECRET}&fb_exchange_token=${c.token}`)
        const j = await r.json()
        if (j.access_token) { const n = { ...c, token: j.access_token as string, expiresAt: Date.now() + (j.expires_in ?? 5184000) * 1000 }; await saveIgConn(profile, n); return n }
      } catch { /* keep the current token */ }
    }
    return c
  } catch { return null }
}

export async function saveIgConn(profile: string, c: IgConn) {
  const w = await put(`${prefix(profile)}.txt`, seal(c), { access: 'public', addRandomSuffix: true, contentType: 'text/plain', cacheControlMaxAge: 0 })
  try { const { blobs } = await list({ prefix: prefix(profile) }); await Promise.all(blobs.filter(b => b.url !== w.url).map(b => del(b.url).catch(() => {}))) } catch { /* best effort */ }
}

export async function dropIgConn(profile: string) {
  try { const { blobs } = await list({ prefix: prefix(profile) }); await Promise.all(blobs.map(b => del(b.url).catch(() => {}))) } catch { /* best effort */ }
}

// Signed, expiring OAuth state so the callback knows which profile it is for and cannot be forged.
export function signState(profile: string): string {
  const body = Buffer.from(JSON.stringify({ p: profile, e: Date.now() + 10 * 60 * 1000, n: randomBytes(6).toString('hex') })).toString('base64url')
  return `${body}.${createHmac('sha256', key()).update(body).digest('base64url')}`
}
export function readState(s: string | null): string | null {
  if (!s) return null
  const [body, sig] = s.split('.')
  if (!body || !sig) return null
  const want = createHmac('sha256', key()).update(body).digest('base64url')
  if (want.length !== sig.length || !timingSafeEqual(Buffer.from(want), Buffer.from(sig))) return null
  try { const j = JSON.parse(Buffer.from(body, 'base64url').toString()); return j.e > Date.now() ? j.p : null } catch { return null }
}
