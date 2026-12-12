import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { identify, profileAccess } from '@/lib/identity'
import { resolveProfile } from '@/lib/profileServer'
import { mergeFeed, validProfile } from '@/lib/feedStore'
import { ai, aiAvailable, jsonOf } from '@/lib/ai'
import type { ResearchItem } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 120

// Video lab. The browser samples frames from a video the user downloaded themselves (the video never
// leaves the phone), sends the small JPEG frames here, and a free AI provider (if one is configured) analyses them.
// With no AI key the browser does its own measured analysis and uses mode "save" to store it.
//   mode "video":    { profile, mode, name, duration, frames: [{t, data}], notes? }  → breakdown of one video
//   mode "strategy": { profile, mode, analyses: [...] }                                 → combined plan
//   mode "save":     { profile, mode, items: [{type,title,body}] }                          → store browser-made results
const day = () => new Date().toISOString().slice(0, 10)
const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 10)

export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  const p = await resolveProfile(id)
  if (!p) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  let b: { mode?: string; name?: string; duration?: number; notes?: string; frames?: { t: number; data: string }[]; analyses?: unknown[]; items?: { type?: string; title?: string; body?: string }[] }
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }

  if (b.mode === 'save') {
    const items: ResearchItem[] = (b.items ?? []).slice(0, 6).filter(x => x.title && x.body).map(x => ({
      id: `vl-${day()}-${hash(String(x.title) + String(x.body))}`, date: day(),
      type: (['viral', 'arc', 'script'].includes(String(x.type)) ? x.type : 'viral') as ResearchItem['type'],
      title: String(x.title).slice(0, 140), body: String(x.body).slice(0, 4000), platform: 'instagram' as const,
    }))
    if (items.length) await mergeFeed(id!, { research: items })
    return NextResponse.json({ ok: true, saved: items.length })
  }
  if (!aiAvailable()) return NextResponse.json({ error: 'No AI provider configured', noAi: true }, { status: 501 })

  if (b.mode === 'strategy') {
    const list = (b.analyses ?? []).slice(0, 5)
    if (!list.length) return NextResponse.json({ error: 'No analyses' }, { status: 400 })
    const out = await ai(
      `You are a short-form strategist for "${p.name}" (${p.tagline}); categories: ${p.categories.join(', ')}.\n` +
      `Here are breakdowns of ${list.length} top-performing videos the user collected:\n${JSON.stringify(list).slice(0, 14000)}\n\n` +
      `Return JSON {"patterns":[string],"strategy":string,"scripts":[{"title":string,"beats":[string]}]}. ` +
      `patterns = what these winners share (max 5). strategy = a 7-day plan in plain text. scripts = 3 original scripts for this profile (no copying), each 4-6 beats.`, { json: true })
    if (!out) return NextResponse.json({ error: 'Analysis failed, try again in a minute.' }, { status: 502 })
    try {
      const j = jsonOf(out) as { patterns: string[]; strategy: string; scripts: { title: string; beats: string[] }[] }
      if (!j?.patterns || !j.scripts) throw new Error('shape')
      const items: ResearchItem[] = [
        { id: `vl-strategy-${day()}-${hash(out)}`, date: day(), type: 'arc', title: `Strategy from ${list.length} top videos`, body: `${j.patterns.map(x => `• ${x}`).join('\n')}\n\n${j.strategy}`, platform: 'instagram' },
        ...j.scripts.slice(0, 3).map(s => ({ id: `vl-script-${day()}-${hash(s.title + out)}`, date: day(), type: 'script' as const, title: s.title, body: s.beats.map((x, i) => `${i + 1}. ${x}`).join('\n'), platform: 'instagram' as const })),
      ]
      await mergeFeed(id!, { research: items })
      return NextResponse.json({ ok: true, result: j, saved: items.length })
    } catch { return NextResponse.json({ error: 'Could not read the result, try again.' }, { status: 502 }) }
  }

  const frames = (b.frames ?? []).slice(0, 16).filter(f => typeof f.data === 'string' && f.data.length < 400_000)
  if (frames.length < 3) return NextResponse.json({ error: 'Not enough frames' }, { status: 400 })
  const out = await ai(
    `These are evenly sampled frames, in time order, from a ${Math.round(b.duration ?? 0)}s short-form video${b.notes ? `. Creator notes/transcript: ${String(b.notes).slice(0, 3000)}` : ''}. ` +
    `Audio is not available, so judge only what you can see (and the notes). Return JSON {"hook":string,"structure":[string],"pacing":string,"onScreenText":[string],"whyItWorks":string,"steal":[string]}. ` +
    `hook = what happens in the first 3 seconds. structure = beats in order. steal = 3 reusable techniques. Be specific, never invent facts you cannot see.`,
    { json: true, images: frames.map(f => f.data.replace(/^data:image\/\w+;base64,/, '')) })
  if (!out) return NextResponse.json({ error: 'Analysis failed, try again in a minute.' }, { status: 502 })
  try {
    const j = jsonOf(out) as Record<string, string & string[]> | null
    if (!j?.hook) throw new Error('shape')
    const item: ResearchItem = {
      id: `vl-${hash((b.name ?? '') + out)}`, date: day(), type: 'viral', title: `Breakdown: ${(b.name ?? 'video').replace(/\.[a-z0-9]+$/i, '').slice(0, 80)}`,
      body: `Hook: ${j.hook}\n\nStructure:\n${(j.structure ?? []).map((x: string, i: number) => `${i + 1}. ${x}`).join('\n')}\n\nPacing: ${j.pacing}\n\nWhy it works: ${j.whyItWorks}\n\nSteal: ${(j.steal ?? []).join(' · ')}`,
      platform: 'instagram',
    }
    await mergeFeed(id!, { research: [item] })
    return NextResponse.json({ ok: true, result: j })
  } catch { return NextResponse.json({ error: 'Could not read the result, try again.' }, { status: 502 }) }
}
