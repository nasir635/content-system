import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { resolveProfile } from '@/lib/profileServer'
import { mergeFeed, validProfile } from '@/lib/feedStore'
import { runResearch } from '@/lib/research'
import { getProfileContext } from '@/lib/profileContext'
import { aiProvider } from '@/lib/ai'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 120

// "Refresh research" button: free open sources (+ optional free API keys), saved to this profile's feed.
export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  const p = await resolveProfile(id)
  if (!p) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  const r = await runResearch(p, req.nextUrl.searchParams.get('region') ?? undefined, await getProfileContext(p))
  if (r.items.length) await mergeFeed(id!, { research: r.items })
  return NextResponse.json({ ok: true, added: r.items.length, sources: r.sources, keys: { youtube: !!process.env.YOUTUBE_API_KEY, ai: aiProvider() } })
}
