import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { readDirection, writeDirection } from '@/lib/directionStore'
import { cleanIdentity, cleanText, type Direction } from '@/lib/direction'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

async function gate(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return { err: NextResponse.json({ error: 'Bad profile' }, { status: 400 }) }
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return { err: NextResponse.json({ error: a.error }, { status: a.status }) }
  return { id: id! }
}

export async function GET(req: NextRequest) {
  const g = await gate(req); if (g.err) return g.err
  try { return NextResponse.json(await readDirection(g.id!)) } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

// Actions (never a whole-document overwrite): setIdentity | answer | decide
export async function PUT(req: NextRequest) {
  const g = await gate(req); if (g.err) return g.err
  let b: Record<string, unknown> = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  const now = new Date().toISOString()
  const day = now.slice(0, 10)
  try {
    const d: Direction = await readDirection(g.id!)
    if (b.action === 'setIdentity') {
      const ident = cleanIdentity(b.identity, now)
      if (!ident) return NextResponse.json({ error: 'Write the one-line direction first' }, { status: 400 })
      if (d.identity) d.history = [{ date: day, identity: d.identity, note: 'replaced by hand' }, ...d.history].slice(0, 60)
      d.identity = ident
      if (d.analysis?.decision === 'pending') d.analysis = { ...d.analysis, decision: 'kept' }
    } else if (b.action === 'answer') {
      const qs = (Array.isArray(b.questions) ? b.questions : []).slice(0, 14).map((q: { id?: unknown; q?: unknown }) => ({ id: cleanText(q.id, 40), q: cleanText(q.q, 400) })).filter(q => q.id && q.q)
      const answers: Record<string, string> = {}
      const raw = (b.answers ?? {}) as Record<string, unknown>
      for (const q of qs) answers[q.id] = cleanText(raw[q.id], 2000)
      d.today = { date: cleanText(b.date, 10) || day, questions: qs, answers, answeredAt: now }
    } else if (b.action === 'decide') {
      const a = d.analysis
      if (!a || a.decision !== 'pending') return NextResponse.json({ error: 'Nothing to decide' }, { status: 409 })
      if (b.choice === 'change' && a.proposed) {
        if (d.identity) d.history = [{ date: day, identity: d.identity, note: 'before switching to the new direction' }, ...d.history].slice(0, 60)
        d.identity = { ...a.proposed, setAt: now }
        d.analysis = { ...a, decision: 'changed' }
      } else if (b.choice === 'keep') d.analysis = { ...a, decision: 'kept' }
      else return NextResponse.json({ error: 'Choose keep or change' }, { status: 400 })
    } else return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    return NextResponse.json(await writeDirection(g.id!, d))
  } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}
