import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { getIgConn, dropIgConn, metaConfigured } from '@/lib/connect'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

async function guard(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return { err: NextResponse.json({ error: 'Bad profile' }, { status: 400 }) }
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return { err: NextResponse.json({ error: a.error }, { status: a.status }) }
  return { id: id! }
}

export async function GET(req: NextRequest) {
  const g = await guard(req); if (g.err) return g.err
  const c = await getIgConn(g.id)
  return NextResponse.json({ appConfigured: metaConfigured(), connected: !!c, username: c?.username ?? null, expiresAt: c?.expiresAt ?? null })
}

export async function DELETE(req: NextRequest) {
  const g = await guard(req); if (g.err) return g.err
  await dropIgConn(g.id)
  return NextResponse.json({ ok: true })
}
