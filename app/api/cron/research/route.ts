import { NextRequest, NextResponse } from 'next/server'
import { allSyncableProfileIds, resolveProfile } from '@/lib/profileServer'
import { mergeFeed } from '@/lib/feedStore'
import { runResearch } from '@/lib/research'
import { getProfileContext } from '@/lib/profileContext'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 300

// Vercel Cron, once a day (see vercel.json). Same bearer secret as the sync cron.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const out: Record<string, number> = {}
  const t0 = Date.now()
  for (const id of await allSyncableProfileIds()) {
    if (Date.now() - t0 > 240000) break
    const p = await resolveProfile(id)
    if (!p) continue
    const r = await runResearch(p, undefined, await getProfileContext(p))
    if (r.items.length) await mergeFeed(id, { research: r.items })
    out[id] = r.items.length
  }
  return NextResponse.json({ ok: true, out })
}
