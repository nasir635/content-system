import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { allSyncableProfileIds } from '@/lib/profileServer'
import { readHandle, writeHandle, readStateHandle } from '@/lib/handleStore'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// Machine endpoint (key-protected): the profiles whose Instagram data is due a refresh.
//   GET /api/handle/queue   header x-ingest-key   ->  { due: [{ profile, handle, status, lastSyncAt, reason }], total }
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
const HOURS = 6   // a refresh at least every 6 hours for any attached account

export async function GET(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  if (!secret || !same(req.headers.get('x-ingest-key') ?? '', secret)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const due: { profile: string; handle: string; status: string; lastSyncAt?: string; reason: string }[] = []
  let total = 0
  for (const id of await allSyncableProfileIds()) {
    let h = await readHandle(id).catch(() => null)
    // A handle saved on the profile (Connections page) starts the pipeline even if the browser never registered it.
    const saved = await readStateHandle(id)
    if (saved && (!h || h.handle.toLowerCase() !== saved.toLowerCase())) {
      const now = new Date().toISOString()
      h = await writeHandle(id, { handle: saved, platform: 'instagram', setAt: now, status: 'queued', syncRequestedAt: now }).catch(() => h)
    }
    if (!h || !h.handle) continue
    total++
    const last = h.lastSyncAt ? Date.parse(h.lastSyncAt) : 0
    const asked = h.syncRequestedAt ? Date.parse(h.syncRequestedAt) : 0
    const reason = !last ? 'new' : asked > last ? 'requested' : Date.now() - last > HOURS * 3600_000 ? 'stale' : ''
    if (reason) due.push({ profile: id, handle: h.handle, status: h.status, lastSyncAt: h.lastSyncAt, reason })
  }
  return NextResponse.json({ due, total })
}
