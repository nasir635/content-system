import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { validProfile } from '@/lib/feedStore'
import { readHandle, writeHandle } from '@/lib/handleStore'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Machine endpoint (key-protected): the sync reports what it did.
//   POST { profile, status: "synced" | "error", note?, source?: "account" | "public", followers? }
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
export async function POST(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  if (!secret || !same(req.headers.get('x-ingest-key') ?? '', secret)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let b: { profile?: string; status?: string; note?: string; source?: string; followers?: number } = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  if (!validProfile(b.profile ?? null)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const cur = await readHandle(b.profile!)
  if (!cur) return NextResponse.json({ error: 'No handle for this profile' }, { status: 404 })
  const ok = b.status === 'synced'
  await writeHandle(b.profile!, {
    ...cur, status: ok ? 'synced' : 'error', lastSyncAt: new Date().toISOString(), lastNote: String(b.note ?? '').slice(0, 200),
    source: b.source === 'account' || b.source === 'public' ? b.source : cur.source, followers: typeof b.followers === 'number' ? b.followers : cur.followers,
  })
  return NextResponse.json({ ok: true })
}
