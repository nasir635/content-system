import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { identify, profileAccess } from '@/lib/identity'
import { resolveProfile } from '@/lib/profileServer'
import { mergeFeed, validProfile } from '@/lib/feedStore'
import { readDirection } from '@/lib/directionStore'
import { ai, aiAvailable, jsonOf } from '@/lib/ai'
import type { ResearchItem } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 120

// Writes a strategy for the profile from its own numbers. The browser sends a compact summary of the
// data it already has; the result is also stored in the profile's research feed (type "arc", id "strat-...").
//   POST /api/strategy?profile=<id>   { context: { kpis, snapshots, topPosts, formats, viral, scriptsReady, ... } }
const day = () => new Date().toISOString().slice(0, 10)
const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 10)
const list = (x: unknown, n = 8) => (Array.isArray(x) ? x.slice(0, n).map(v => String(v).slice(0, 400)) : [])

export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  const p = await resolveProfile(id)
  if (!p) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  let b: { context?: unknown } = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  if (!aiAvailable()) return NextResponse.json({ error: 'No AI provider is configured', noAi: true }, { status: 501 })
  const ctx = JSON.stringify(b.context ?? {}).slice(0, 12000)
  const dir = await readDirection(id!).catch(() => null)
  const identity = dir?.identity ? `Current creative identity: ${dir.identity.statement}. Pillars: ${dir.identity.pillars}. Tone: ${dir.identity.tone}. Look: ${dir.identity.look}.` : 'No creative identity has been set yet.'

  const out = await ai(
    `You are a short-form content strategist for "${p.name}" (${p.tagline}). Categories: ${p.categories.join(', ')}. ${identity}\n` +
    `Here is the account's real data (numbers from analytics, recent posts, research):\n${ctx}\n\n` +
    `Return ONLY JSON: {"summary":string,"working":[string],"fix":[string],"plan":[string],"ideas":[string]}. ` +
    `summary = 3-4 plain sentences on where the account stands and what the numbers say. working = max 4 things that are working, citing the numbers. fix = max 4 problems with a concrete fix each. ` +
    `plan = a 7 day posting plan, one line per day ("Mon: ..."), consistent with the identity. ideas = 5 specific content ideas for this profile. ` +
    `Only use numbers that appear in the data; if the data is thin, say what is missing instead of inventing. No hype.`, { json: true })
  if (!out) return NextResponse.json({ error: 'Could not write the strategy right now, try again in a minute.' }, { status: 502 })
  const j = jsonOf(out) as { summary?: string; working?: string[]; fix?: string[]; plan?: string[]; ideas?: string[] } | null
  if (!j?.summary) return NextResponse.json({ error: 'Could not read the strategy result, try again.' }, { status: 502 })
  const result = { summary: String(j.summary).slice(0, 1500), working: list(j.working, 4), fix: list(j.fix, 4), plan: list(j.plan, 7), ideas: list(j.ideas, 5) }
  const body = `${result.summary}\n\nWhat is working:\n${result.working.map(x => `• ${x}`).join('\n')}\n\nFix next:\n${result.fix.map(x => `• ${x}`).join('\n')}\n\nThis week:\n${result.plan.join('\n')}\n\nIdeas:\n${result.ideas.map(x => `• ${x}`).join('\n')}`
  const item: ResearchItem = { id: `strat-${day()}-${hash(out)}`, date: day(), type: 'arc', title: `Strategy update, ${day()}`, body: body.slice(0, 4000), manual: false }
  try { await mergeFeed(id!, { research: [item] }) } catch { /* the result is still returned */ }
  return NextResponse.json({ ok: true, result, savedId: item.id })
}
