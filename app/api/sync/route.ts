import { NextRequest, NextResponse } from 'next/server'
import { configFor, syncProfile } from '@/lib/sync'
import { validProfile } from '@/lib/feedStore'
import { identify, profileAccess } from '@/lib/identity'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// GET → which platforms have server credentials for this profile. POST → sync now.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  return NextResponse.json({ configured: configFor(id!), ingest: !!process.env.INGEST_SECRET })
}

export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return NextResponse.json({ error: a.error }, { status: a.status })
  return NextResponse.json(await syncProfile(id!))
}
