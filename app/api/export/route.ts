import { NextRequest, NextResponse } from 'next/server'
import { list } from '@vercel/blob'
import { timingSafeEqual } from 'node:crypto'
import { readFeed, validProfile, EMPTY } from '@/lib/feedStore'
import { PROFILE_IDS, PROFILES } from '@/lib/profiles'
import { getProfileContext } from '@/lib/profileContext'
import { readDirection } from '@/lib/directionStore'
import { EMPTY_DIRECTION } from '@/lib/direction'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Read-only machine endpoint for the Notion mirror task (and backups).
//   GET /api/export?profile=<built-in id>   header: x-ingest-key: $INGEST_SECRET
// Returns { profile, state, feed, stateUpdatedAt }. Built-in profiles only: member-created
// profiles belong to their accounts and are never exported here. Nothing is written.
const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export async function GET(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  const given = req.headers.get('x-ingest-key') ?? ''
  if (!secret || !same(given, secret)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id) || !PROFILE_IDS.includes(id!)) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  try {
    const { blobs } = await list({ prefix: `app-state/p-${id}/state` })
    let state: unknown = null
    let stateUpdatedAt: string | null = null
    if (blobs.length) {
      const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
      state = await (await fetch(newest.url, { cache: 'no-store' })).json()
      stateUpdatedAt = new Date(newest.uploadedAt).toISOString()
    }
    const feed = await readFeed(id!).catch(() => EMPTY)
    const direction = await readDirection(id!).catch(() => EMPTY_DIRECTION)
    const def = PROFILES.find(x => x.id === id)
    const context = def ? await getProfileContext(def).catch(() => null) : null
    return NextResponse.json({ profile: id, state, stateUpdatedAt, feed, direction, context })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
