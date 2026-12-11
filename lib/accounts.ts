import { put, list, del } from '@vercel/blob'
import { scryptSync, randomBytes, timingSafeEqual, createHash, randomInt } from 'crypto'
import fs from 'fs'
import path from 'path'
import type { ProfileDef } from './profiles'

// Member accounts. One small JSON document per account under accounts/<id>/.
// Only a salted scrypt hash of the login code is stored — never the code itself.

import { LIMITS, type Plan } from './plans'
export { PRICES, LIMITS, PLAN_LABEL, type Plan } from './plans'

export interface Payment {
  id: string
  at: string
  plan: Plan
  bank: string
  ref: string
  status: 'submitted' | 'confirmed' | 'rejected'
}

export interface Account {
  id: string
  email: string
  name: string
  status: 'pending' | 'active' | 'suspended'
  plan: Plan
  requestedPlan: Plan
  paidUntil?: string
  codeHash?: string
  codeSalt?: string
  codeIssuedAt?: string
  payments: Payment[]
  profiles: ProfileDef[]
  createdAt: string
  lastLoginAt?: string
}

// Local development has no blob store: set LOCAL_ACCOUNTS_DIR to use files instead.
const LOCAL = process.env.NODE_ENV !== 'production' ? process.env.LOCAL_ACCOUNTS_DIR : undefined
export const storageReady = () => !!LOCAL || !!process.env.BLOB_READ_WRITE_TOKEN

export const normEmail = (e: string) => e.trim().toLowerCase()
export const idFor = (email: string) => createHash('sha256').update(normEmail(email)).digest('hex').slice(0, 16)
export const isEmail = (e: string) => /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(e) && e.length <= 254

const cache = new Map<string, { a: Account | null; t: number }>()
const TTL = 15_000

async function fetchJson(url: string) {
  const r = await fetch(url, { cache: 'no-store' })
  return r.json()
}

export async function getAccount(id: string): Promise<Account | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  const hit = cache.get(id)
  if (hit && Date.now() - hit.t < TTL) return hit.a
  let a: Account | null = null
  try {
    if (LOCAL) {
      const f = path.join(LOCAL, `${id}.json`)
      a = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null
    } else if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { blobs } = await list({ prefix: `accounts/${id}/` })
      if (blobs.length) {
        const newest = [...blobs].sort((x, y) => +new Date(y.uploadedAt) - +new Date(x.uploadedAt))[0]
        a = await fetchJson(newest.url)
      }
    }
  } catch { a = null }
  cache.set(id, { a, t: Date.now() })
  return a
}

export async function saveAccount(a: Account): Promise<void> {
  if (LOCAL) {
    fs.mkdirSync(LOCAL, { recursive: true })
    fs.writeFileSync(path.join(LOCAL, `${a.id}.json`), JSON.stringify(a))
  } else {
    const written = await put(`accounts/${a.id}/a.json`, JSON.stringify(a), {
      access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0,
    })
    try {
      const { blobs } = await list({ prefix: `accounts/${a.id}/` })
      await Promise.all(blobs.filter(b => b.url !== written.url).map(b => del(b.url).catch(() => {})))
    } catch { /* best effort */ }
  }
  cache.set(a.id, { a, t: Date.now() })
}

export async function deleteAccount(id: string): Promise<void> {
  if (LOCAL) { try { fs.unlinkSync(path.join(LOCAL, `${id}.json`)) } catch { /* gone */ } }
  else {
    const { blobs } = await list({ prefix: `accounts/${id}/` })
    await Promise.all(blobs.map(b => del(b.url).catch(() => {})))
  }
  cache.delete(id)
}

export async function listAccounts(): Promise<Account[]> {
  if (LOCAL) {
    if (!fs.existsSync(LOCAL)) return []
    return fs.readdirSync(LOCAL).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(LOCAL, f), 'utf8')))
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return []
  const all: { url: string; pathname: string; uploadedAt: Date }[] = []
  let cursor: string | undefined
  do {
    const r = await list({ prefix: 'accounts/', cursor, limit: 1000 })
    all.push(...r.blobs)
    cursor = r.hasMore ? r.cursor : undefined
  } while (cursor)
  const newest = new Map<string, (typeof all)[number]>()
  for (const b of all) {
    const id = b.pathname.split('/')[1]
    const cur = newest.get(id)
    if (!cur || +new Date(b.uploadedAt) > +new Date(cur.uploadedAt)) newest.set(id, b)
  }
  const out = await Promise.all([...newest.values()].map(b => fetchJson(b.url).catch(() => null)))
  return out.filter(Boolean) as Account[]
}

// ── access codes ─────────────────────────────────────────────
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O/1/I/L
export const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')

/** Sets a fresh code on the account (hash only) and returns the plain code once. */
export function issueCode(a: Account): string {
  const raw = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
  a.codeSalt = randomBytes(16).toString('hex')
  a.codeHash = scryptSync(raw, a.codeSalt, 64).toString('hex')
  a.codeIssuedAt = new Date().toISOString()
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`
}

export function checkCode(a: Account, code: string): boolean {
  if (!a.codeHash || !a.codeSalt) return false
  const cand = scryptSync(normCode(code), a.codeSalt, 64)
  const stored = Buffer.from(a.codeHash, 'hex')
  return cand.length === stored.length && timingSafeEqual(cand, stored)
}

export const isActive = (a: Account) => a.status === 'active' && !!a.paidUntil && Date.parse(a.paidUntil) > Date.now()
export const profileLimit = (a: Account) => LIMITS[a.plan]

/** Everything the browser may see about an account (no hashes). */
export function publicView(a: Account) {
  const { codeHash, codeSalt, ...rest } = a // eslint-disable-line @typescript-eslint/no-unused-vars
  return { ...rest, hasCode: !!codeHash, active: isActive(a), limit: profileLimit(a) }
}

export function addMonth(from: Date, months = 1) {
  const d = new Date(from)
  d.setUTCDate(d.getUTCDate() + 30 * months)
  return d
}

// ── tiny in-memory rate limiter (per server instance — a speed bump, not a wall) ──
const hits = new Map<string, number[]>()
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const arr = (hits.get(key) ?? []).filter(t => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  return arr.length > max
}
