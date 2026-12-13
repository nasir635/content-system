import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { readPalette, writePalette } from '@/lib/paletteStore'
import { extractFromFeed } from '@/lib/paletteServer'
import { cleanPalette } from '@/lib/palette'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

async function gate(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return { err: NextResponse.json({ error: 'Bad profile' }, { status: 400 }) }
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return { err: NextResponse.json({ error: a.error }, { status: a.status }) }
  return { id: id! }
}

export async function GET(req: NextRequest) {
  const g = await gate(req); if (g.err) return g.err
  try { return NextResponse.json(await readPalette(g.id!)) } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

// Actions: extract (read the Instagram grid) | mode | custom
export async function PUT(req: NextRequest) {
  const g = await gate(req); if (g.err) return g.err
  let b: Record<string, unknown> = {}
  try { b = await req.json() } catch { return NextResponse.json({ error: 'Bad JSON' }, { status: 400 }) }
  try {
    const d = await readPalette(g.id!)
    if (b.action === 'extract') {
      const r = await extractFromFeed(g.id!)
      if ('error' in r) return NextResponse.json({ error: r.error }, { status: 422 })
      d.auto = r.auto
    } else if (b.action === 'mode') {
      if (!['auto', 'custom', 'default'].includes(String(b.mode))) return NextResponse.json({ error: 'Bad mode' }, { status: 400 })
      d.mode = b.mode as 'auto' | 'custom' | 'default'
    } else if (b.action === 'custom') {
      const c = cleanPalette(b.palette)
      if (!c) return NextResponse.json({ error: 'Every colour must be a hex value like #A62C23' }, { status: 400 })
      d.custom = c; d.mode = 'custom'
    } else return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    return NextResponse.json(await writePalette(g.id!, d))
  } catch (e) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}
