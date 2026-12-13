import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { resolveProfile } from '@/lib/profileServer'
import { PROFILES, reservedHandles } from '@/lib/profiles'
import { readHandle, writeHandle, cleanHandle, validHandle, type HandleRec } from '@/lib/handleStore'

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
  try { return NextResponse.json((await readHandle(g.id!)) ?? null) } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

// PUT { handle }  attach (or change) the Instagram account  ->  the whole pipeline starts for this profile
// PUT { action: "sync" }  ask for fresh data now
export async function PUT(req: NextRequest) {
  const g = await gate(req); if (g.err) return g.err
  let b: { handle?: unknown; action?: string } = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  const now = new Date().toISOString()
  try {
    const cur = await readHandle(g.id!)
    if (b.action === 'sync') {
      if (!cur) return NextResponse.json({ error: 'Add an Instagram handle first' }, { status: 409 })
      return NextResponse.json(await writeHandle(g.id!, { ...cur, status: 'queued', syncRequestedAt: now }))
    }
    const handle = cleanHandle(b.handle)
    if (!handle) { // removing the handle detaches the account
      if (cur) await writeHandle(g.id!, { ...cur, handle: '', status: 'queued', lastNote: 'detached' })
      return NextResponse.json({ handle: '', detached: true })
    }
    if (!validHandle(handle)) return NextResponse.json({ error: 'That does not look like an Instagram handle' }, { status: 400 })
    // A member profile may not claim a handle that belongs to one of the built-in profiles.
    const def = await resolveProfile(g.id!)
    if (def && !PROFILES.some(p => p.id === def.id) && reservedHandles().includes(handle.toLowerCase())) return NextResponse.json({ error: 'This handle is reserved' }, { status: 409 })
    if (cur && cur.handle.toLowerCase() === handle.toLowerCase()) return NextResponse.json(cur)
    const rec: HandleRec = { handle, platform: 'instagram', setAt: now, status: 'queued', syncRequestedAt: now }
    return NextResponse.json(await writeHandle(g.id!, rec))
  } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}
