import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { validProfile } from '@/lib/feedStore'
import { resolveProfile } from '@/lib/profileServer'
import { readDirection, writeDirection } from '@/lib/directionStore'
import { cleanIdentity, cleanText } from '@/lib/direction'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Machine endpoint for the daily creative-direction task (key-protected, like /api/ingest):
//   POST { profile, questions?: { date, questions: [{id,q}] }, analysis?: { forDate, summary, deviates, proposed? } }
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

export async function POST(req: NextRequest) {
  const secret = process.env.INGEST_SECRET
  if (!secret || !same(req.headers.get('x-ingest-key') ?? '', secret)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let b: Record<string, unknown> = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  const id = typeof b.profile === 'string' ? b.profile : null
  if (!validProfile(id) || !(await resolveProfile(id!))) return NextResponse.json({ error: 'Unknown profile' }, { status: 404 })
  const now = new Date().toISOString()
  try {
    const d = await readDirection(id!)
    const q = b.questions as { date?: unknown; questions?: { id?: unknown; q?: unknown }[] } | undefined
    if (q && Array.isArray(q.questions)) {
      const date = cleanText(q.date, 10) || now.slice(0, 10)
      const questions = q.questions.slice(0, 14).map(x => ({ id: cleanText(x.id, 40) || `q${Math.random().toString(36).slice(2, 7)}`, q: cleanText(x.q, 400) })).filter(x => x.q)
      // A new day replaces the old questions; the same day only refreshes unanswered ones.
      if (questions.length && (!d.today || d.today.date !== date || !d.today.answeredAt)) d.today = { date, questions, answers: d.today?.date === date ? d.today.answers : {} }
    }
    const a = b.analysis as { forDate?: unknown; summary?: unknown; deviates?: unknown; proposed?: unknown } | undefined
    if (a && cleanText(a.summary, 1500)) {
      const proposed = a.deviates ? cleanIdentity(a.proposed, now) ?? undefined : undefined
      const deviates = !!a.deviates && !!proposed && !!d.identity
      d.analysis = { forDate: cleanText(a.forDate, 10) || now.slice(0, 10), at: now, summary: cleanText(a.summary, 1500), deviates, proposed, decision: deviates ? 'pending' : 'none' }
    }
    await writeDirection(id!, d)
    return NextResponse.json({ ok: true })
  } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}
