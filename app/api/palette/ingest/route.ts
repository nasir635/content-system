import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { validProfile } from '@/lib/feedStore'
import { resolveProfile } from '@/lib/profileServer'
import { readPalette, writePalette } from '@/lib/paletteStore'
import { extractFromFeed } from '@/lib/paletteServer'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// Machine endpoint (key-protected like /api/ingest): POST { profile, action: "extract" } reads the Instagram grid
// pictures already stored in the profile's feed and saves the auto palette. Never changes a custom palette.
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
export async function POST(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  if (!secret || !same(req.headers.get('x-ingest-key') ?? '', secret)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let b: { profile?: string; action?: string } = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  if (!validProfile(b.profile ?? null) || !(await resolveProfile(b.profile))) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  if (b.action !== 'extract') return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  const r = await extractFromFeed(b.profile!)
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: 422 })
  const d = await readPalette(b.profile!)
  d.auto = r.auto
  await writePalette(b.profile!, d)
  return NextResponse.json({ ok: true, palette: r.auto })
}
