import { NextRequest, NextResponse } from 'next/server'
import { readFeed, validProfile, EMPTY } from '@/lib/feedStore'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  if (!validProfile(id)) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  try { return NextResponse.json(await readFeed(id!)) } catch { return NextResponse.json(EMPTY) }
}
