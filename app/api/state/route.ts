import { NextRequest, NextResponse } from 'next/server'
import { put, list, del } from '@vercel/blob'
import { identify, profileAccess } from '@/lib/identity'

// Single-document cloud store for the whole portal. Small payload (text + image
// URLs only — the images themselves live as their own blobs). Saved on every
// change from the client, read on load from any device.

// Each profile has its own blob under app-state/p-<id>/. The pre-profiles
// workspace lives at app-state/state*.json and is still served when no profile
// is given (used by the one-time "import legacy data" action).
function prefixFor(req: NextRequest) {
  const profile = req.nextUrl.searchParams.get('profile')
  if (!profile) return 'app-state/state'
  if (!/^[a-z0-9-]{1,40}$/.test(profile)) return null
  return `app-state/p-${profile}/`
}

// The feed (research/analytics) lives beside the state under the same folder, so only
// ever read or clean up the `state*` blobs — never the feed — or one clobbers the other.
const stateOnly = (prefix: string) => (prefix.endsWith('/') ? `${prefix}state` : prefix)

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function isConfigured() {
  return !!process.env.BLOB_READ_WRITE_TOKEN
}

async function authorize(req: NextRequest) {
  const who = await identify(req)
  const profile = req.nextUrl.searchParams.get('profile')
  // The pre-profiles legacy workspace belongs to the owner only.
  if (!profile) return who.role === 'owner' ? null : NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const a = profileAccess(who, profile)
  return a.ok ? null : NextResponse.json({ error: a.error }, { status: a.status })
}

export async function GET(req: NextRequest) {
  const PREFIX = prefixFor(req)
  if (!PREFIX) return NextResponse.json({ error: 'Bad profile' }, { status: 400 })
  const denied = await authorize(req); if (denied) return denied
  if (!isConfigured()) {
    return NextResponse.json({ configured: false, data: null })
  }
  try {
    const { blobs } = await list({ prefix: stateOnly(PREFIX) })
    if (!blobs.length) return NextResponse.json({ configured: true, data: null })
    const newest = [...blobs].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    )[0]
    const res = await fetch(newest.url, { cache: 'no-store' })
    const data = await res.json()
    return NextResponse.json({ configured: true, data })
  } catch (e) {
    return NextResponse.json({ configured: true, data: null, error: String(e) }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const PREFIX = prefixFor(req)
  if (!PREFIX || PREFIX === 'app-state/state') return NextResponse.json({ error: 'Profile required' }, { status: 400 })
  const denied = await authorize(req); if (denied) return denied
  if (!isConfigured()) {
    return NextResponse.json({ configured: false, ok: false })
  }
  try {
    const body = await req.text()
    const written = await put(`${PREFIX}state.json`, body, {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    })
    // Drop older snapshots so the store doesn't accumulate.
    try {
      const { blobs } = await list({ prefix: stateOnly(PREFIX) })
      await Promise.all(
        blobs.filter(b => b.url !== written.url).map(b => del(b.url).catch(() => {}))
      )
    } catch { /* cleanup is best-effort */ }
    return NextResponse.json({ configured: true, ok: true })
  } catch (e) {
    return NextResponse.json({ configured: true, ok: false, error: String(e) }, { status: 500 })
  }
}
