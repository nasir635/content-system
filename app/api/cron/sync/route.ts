import { NextRequest, NextResponse } from 'next/server'
import { allSyncableProfileIds } from '@/lib/profileServer'
import { configFor, syncProfile } from '@/lib/sync'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 300

// Vercel Cron hits this daily (see vercel.json) with `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const out: Record<string, unknown> = {}
  for (const id of await allSyncableProfileIds()) {
    const c = configFor(id)
    if (c.instagram || c.facebook) out[id] = await syncProfile(id)
  }
  return NextResponse.json({ ok: true, out })
}
