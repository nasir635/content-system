import { list } from '@vercel/blob'
import { createHash } from 'node:crypto'
import { readDirection } from './directionStore'
import type { ProfileDef } from './profiles'

// What research is built on: the profile's content categories, its creative identity (Creative Direction)
// and its visual identity (palette, type, look). When any of them changes, `hash` changes, so research
// can tell it must start fresh.
export interface CategoryCtx { name: string; description: string; rules: string; shotTypes: string }
export interface ProfileContext {
  profile: string
  name: string
  tagline: string
  categories: CategoryCtx[]          // empty = no categories: follow the overall identity
  categorySource: 'portal' | 'defaults'
  identity: { statement: string; pillars: string; tone: string; look: string } | null
  visual: { palette: string[]; font: string; look: string; tone: string }
  hash: string
}

async function readStateCategories(id: string): Promise<CategoryCtx[] | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null
  try {
    const { blobs } = await list({ prefix: `app-state/p-${id}/state` })
    if (!blobs.length) return null
    const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
    const d = await (await fetch(newest.url, { cache: 'no-store' })).json()
    const cats = Array.isArray(d?.categories) ? d.categories : null
    if (!cats) return null
    return cats.filter((c: { name?: unknown }) => typeof c?.name === 'string' && c.name.trim()).map((c: Record<string, unknown>) => ({
      name: String(c.name).trim().slice(0, 60), description: String(c.description ?? '').slice(0, 300), rules: String(c.rules ?? '').slice(0, 400), shotTypes: String(c.shotTypes ?? '').slice(0, 300),
    }))
  } catch { return null }
}

export async function getProfileContext(p: ProfileDef): Promise<ProfileContext> {
  const fromState = await readStateCategories(p.id)
  const categories: CategoryCtx[] = fromState ?? p.categories.map(name => ({ name, description: '', rules: '', shotTypes: '' }))
  const dir = await readDirection(p.id).catch(() => null)
  const i = dir?.identity ?? null
  const identity = i ? { statement: i.statement, pillars: i.pillars, tone: i.tone, look: i.look } : null
  const visual = { palette: p.palette.names.slice(0, 5), font: p.font.split(',')[0].replace(/'/g, ''), look: i?.look ?? '', tone: i?.tone ?? '' }
  const hash = createHash('sha1').update(JSON.stringify([categories.map(c => [c.name, c.description, c.rules, c.shotTypes]), identity, visual])).digest('hex').slice(0, 12)
  return { profile: p.id, name: p.name, tagline: p.tagline, categories, categorySource: fromState ? 'portal' : 'defaults', identity, visual, hash }
}
