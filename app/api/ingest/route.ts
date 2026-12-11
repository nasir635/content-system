import { NextRequest, NextResponse } from 'next/server'
import { mergeFeed, validProfile } from '@/lib/feedStore'
import { resolveProfile } from '@/lib/profileServer'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Machine-to-machine endpoint. The daily research agent (Claude + vidIQ / Sandcastle
// connectors) and any other scraper POST here:
//   POST /api/ingest   header: x-ingest-key: $INGEST_SECRET
//   { profile, metrics?: MetricSnapshot[], posts?: PostRecord[], research?: ResearchItem[] }
export async function POST(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  if (!secret || req.headers.get('x-ingest-key') !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  let body: { profile?: string; metrics?: unknown[]; posts?: unknown[]; research?: unknown[] } = {}
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  if (!validProfile(body.profile ?? null)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  // Only profiles that exist (built-in, or owned by a member account) may receive data.
  if (!(await resolveProfile(body.profile!))) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  const arr = (x: unknown) => (Array.isArray(x) ? x : [])
  const feed = await mergeFeed(body.profile!, {
    metrics: arr(body.metrics) as never, posts: arr(body.posts) as never, research: arr(body.research) as never,
  })
  return NextResponse.json({ ok: true, counts: { metrics: feed.metrics.length, posts: feed.posts.length, research: feed.research.length } })
}
