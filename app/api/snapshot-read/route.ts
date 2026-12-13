import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { ai, aiAvailable, jsonOf } from '@/lib/ai'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 120

// Reads analytics screenshots (Instagram Insights, TikTok Analytics, ...) and returns the numbers it can
// actually see. The browser shrinks each image to a small JPEG first. Nothing is stored here.
//   POST /api/snapshot-read?profile=<id>   { platform, images: [base64 jpeg, ...] }  ->  { values, note }
const KEYS = ['followers', 'following', 'reach', 'views', 'profileVisits', 'accountsEngaged', 'interactions', 'likes', 'comments', 'shares', 'saves', 'newFollowers', 'unfollows', 'websiteClicks'] as const

// "1,234" / "12.5K" / "3.4M" -> integer, or undefined
function toNum(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.max(0, Math.round(v))
  if (typeof v !== 'string') return undefined
  const m = /^\s*([\d.,]+)\s*([kmb])?\s*$/i.exec(v)
  if (!m) return undefined
  const n = parseFloat(m[1].replace(/,/g, ''))
  if (!Number.isFinite(n)) return undefined
  const u = (m[2] ?? '').toLowerCase()
  return Math.round(n * (u === 'k' ? 1e3 : u === 'm' ? 1e6 : u === 'b' ? 1e9 : 1))
}

export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  let b: { platform?: string; images?: string[] } = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  const platform = ['instagram', 'tiktok', 'pinterest', 'facebook'].includes(String(b.platform)) ? String(b.platform) : 'instagram'
  const images = (b.images ?? []).filter(x => typeof x === 'string' && x.length > 500).map(x => x.replace(/^data:image\/\w+;base64,/, '')).slice(0, 6)
  if (!images.length) return NextResponse.json({ error: 'Add at least one screenshot' }, { status: 400 })
  if (images.reduce((n, x) => n + x.length, 0) > 4_200_000) return NextResponse.json({ error: 'Screenshots are too large, try fewer or smaller ones' }, { status: 413 })
  if (!aiAvailable()) return NextResponse.json({ error: 'No AI provider is configured', noAi: true }, { status: 501 })

  const out = await ai(
    `These are ${images.length} screenshot(s) of the ${platform} analytics/insights screens for one account. ` +
    `Read the numbers that are clearly visible and return ONLY JSON: {"values":{${KEYS.map(k => `"${k}":number|null`).join(',')}},"range":string|null,"note":string}. ` +
    `Meaning: followers=total followers; following=accounts followed; reach=accounts reached (or total audience); views=total views/impressions for the shown period; profileVisits=profile views/visits; ` +
    `accountsEngaged=accounts engaged; interactions=total interactions/engagements; likes, comments, shares, saves=totals for the period; newFollowers=follows gained; unfollows=follows lost; websiteClicks=link/website taps or outbound clicks. ` +
    `Rules: use the headline total for the date range shown (not a single day, not a percent change); write plain integers (1.2K = 1200, 3.4M = 3400000); ` +
    `if a number is not visible or you are unsure, use null; never guess or calculate. range = the date range text you saw (e.g. "Last 30 days"). note = one short sentence about anything the user should double-check.`,
    { json: true, images })
  if (!out) return NextResponse.json({ error: 'Could not read the screenshots right now, try again in a minute.' }, { status: 502 })
  const j = jsonOf(out) as { values?: Record<string, unknown>; range?: string | null; note?: string } | null
  if (!j?.values) return NextResponse.json({ error: 'Could not read the numbers from these screenshots.' }, { status: 502 })
  const values: Record<string, number> = {}
  for (const k of KEYS) { const n = toNum(j.values[k]); if (n !== undefined) values[k] = n }
  return NextResponse.json({ ok: true, values, range: typeof j.range === 'string' ? j.range.slice(0, 60) : null, note: typeof j.note === 'string' ? j.note.slice(0, 300) : '', found: Object.keys(values).length })
}
