// Signed session tokens for member accounts. Web-Crypto only, so it runs in both
// the Edge middleware and Node route handlers.
const enc = new TextEncoder()
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')

async function hmac(payload: string): Promise<string | null> {
  const secret = process.env.AUTH_SECRET
  if (!secret) return null
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(payload)))
}

const same = (a: string, b: string) => {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export const USER_COOKIE = 'cos_user'
export const GUEST_COOKIE = 'cos_guest'
export const OWNER_COOKIE = 'cos_session'
export const USER_MAX_AGE = 60 * 60 * 24 * 30

export async function signUser(uid: string): Promise<string | null> {
  const exp = Math.floor(Date.now() / 1000) + USER_MAX_AGE
  const p = `${uid}.${exp}`
  const sig = await hmac(p)
  return sig ? `${p}.${sig}` : null
}

/** Returns the account id if the token is genuine and unexpired. */
export async function verifyUser(token?: string | null): Promise<string | null> {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [uid, exp, sig] = parts
  if (!/^[a-f0-9]{16}$/.test(uid) || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return null
  const expect = await hmac(`${uid}.${exp}`)
  return expect && same(expect, sig) ? uid : null
}
