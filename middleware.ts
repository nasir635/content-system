import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyUser, USER_COOKIE, GUEST_COOKIE, OWNER_COOKIE } from '@/lib/token'

// Who is who:
//   owner  — the original password (cos_session == AUTH_SECRET): everything, incl. /admin
//   member — signed cos_user cookie from an access code: the app, minus /admin
//   guest  — cos_guest: the sample-data demo only, a handful of pages, no data APIs
//   anyone — landing page, login/sign-up, and machine endpoints with their own secrets
const PUBLIC_PAGES = ['/', '/login', '/demo']
const PUBLIC_API = ['/api/auth', '/api/me', '/api/account/signup', '/api/account/login', '/api/account/logout', '/api/ingest', '/api/export', '/api/direction/ingest', '/api/palette/ingest', '/api/handle/queue', '/api/handle/ingest', '/api/cron/', '/api/design']
const GUEST_PAGES = ['/strategy', '/calendar', '/research', '/before-script', '/locked', '/demo']

const startsAny = (p: string, list: string[]) => list.some(x => p === x || p.startsWith(x.endsWith('/') ? x : x + '/'))
const json = (status: number, error: string) =>
  new NextResponse(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json' } })

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (PUBLIC_PAGES.includes(pathname) || startsAny(pathname, PUBLIC_API)) return NextResponse.next()

  const isApi = pathname.startsWith('/api/')
  const secret = process.env.AUTH_SECRET
  const owner = req.cookies.get(OWNER_COOKIE)?.value
  if (secret && owner === secret) return NextResponse.next()

  const adminArea = pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin')

  const uid = await verifyUser(req.cookies.get(USER_COOKIE)?.value)
  if (uid) {
    if (!adminArea) return NextResponse.next()
    if (isApi) return json(403, 'Owner only')
    const url = req.nextUrl.clone(); url.pathname = '/profiles'; url.search = ''
    return NextResponse.redirect(url)
  }

  if (req.cookies.get(GUEST_COOKIE)?.value && !adminArea) {
    if (isApi) return json(401, 'Sign in to use this')
    if (startsAny(pathname, GUEST_PAGES)) return NextResponse.next()
    const url = req.nextUrl.clone(); url.pathname = '/locked'; url.search = `?f=${encodeURIComponent(pathname)}`
    return NextResponse.redirect(url)
  }

  if (isApi) return json(401, 'Unauthorized')
  const url = req.nextUrl.clone()
  url.pathname = '/login'
  url.search = pathname !== '/' ? `?from=${encodeURIComponent(pathname)}` : ''
  return NextResponse.redirect(url)
}

export const config = {
  // Run on everything except Next internals and the static icon files.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|icon|apple-icon|apple-icon.png|img/|manifest.webmanifest|sw.js|offline.html|icons/|robots.txt|sitemap.xml).*)'],
}
