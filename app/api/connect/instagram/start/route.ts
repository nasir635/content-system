import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { validProfile } from '@/lib/feedStore'
import { metaConfigured, signState } from '@/lib/connect'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('profile')
  const back = (m: string) => NextResponse.redirect(new URL(`/connections?ig=${encodeURIComponent(m)}`, req.nextUrl.origin))
  if (!validProfile(id)) return back('Bad profile')
  const a = profileAccess(await identify(req), id!)
  if (!a.ok) return back(a.error)
  if (!metaConfigured()) return back('Add META_APP_ID and META_APP_SECRET first')
  const redirect = `${process.env.APP_URL || req.nextUrl.origin}/api/connect/instagram/callback`
  const u = new URL('https://www.facebook.com/v21.0/dialog/oauth')
  u.searchParams.set('client_id', process.env.META_APP_ID!)
  u.searchParams.set('redirect_uri', redirect)
  u.searchParams.set('state', signState(id!))
  u.searchParams.set('scope', 'instagram_basic,instagram_manage_insights,pages_show_list,pages_read_engagement')
  return NextResponse.redirect(u)
}
