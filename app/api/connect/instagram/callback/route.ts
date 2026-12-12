import { NextRequest, NextResponse } from 'next/server'
import { identify, profileAccess } from '@/lib/identity'
import { metaConfigured, readState, saveIgConn } from '@/lib/connect'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const G = 'https://graph.facebook.com/v21.0'

export async function GET(req: NextRequest) {
  const done = (m: string) => NextResponse.redirect(new URL(`/connections?ig=${encodeURIComponent(m)}`, req.nextUrl.origin))
  const profile = readState(req.nextUrl.searchParams.get('state'))
  if (!profile) return done('Link expired, try again')
  const a = profileAccess(await identify(req), profile)
  if (!a.ok) return done(a.error)
  const code = req.nextUrl.searchParams.get('code')
  if (!code || !metaConfigured()) return done(req.nextUrl.searchParams.get('error_description') || 'Instagram connection was cancelled')
  try {
    const redirect = `${process.env.APP_URL || req.nextUrl.origin}/api/connect/instagram/callback`
    const base = `client_id=${process.env.META_APP_ID}&client_secret=${process.env.META_APP_SECRET}`
    const short = await (await fetch(`${G}/oauth/access_token?${base}&redirect_uri=${encodeURIComponent(redirect)}&code=${encodeURIComponent(code)}`)).json()
    if (!short.access_token) throw new Error(short.error?.message || 'Token exchange failed')
    const long = await (await fetch(`${G}/oauth/access_token?grant_type=fb_exchange_token&${base}&fb_exchange_token=${short.access_token}`)).json()
    const token: string = long.access_token || short.access_token
    const pages = await (await fetch(`${G}/me/accounts?fields=name,instagram_business_account{id,username}&limit=50&access_token=${token}`)).json()
    const hit = (pages.data ?? []).find((p: { instagram_business_account?: { id: string } }) => p.instagram_business_account)
    if (!hit) throw new Error('No Instagram Business or Creator account is linked to your Facebook Pages')
    await saveIgConn(profile, { token, uid: hit.instagram_business_account.id, username: hit.instagram_business_account.username, expiresAt: Date.now() + (long.expires_in ?? 5184000) * 1000 })
    return done('connected')
  } catch (e) { return done((e as Error).message) }
}
