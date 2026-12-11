import { NextRequest, NextResponse } from 'next/server'
import { put, list, del } from '@vercel/blob'
import { identify } from '@/lib/identity'
import { sanitize } from '@/lib/design'

// The whole-site design (colours, fonts, per-element styles, photos). Anyone may read it
// (the public homepage needs it); only the owner may change it.
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const PREFIX = 'design/config'

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ design: null })
  try {
    const { blobs } = await list({ prefix: PREFIX })
    if (!blobs.length) return NextResponse.json({ design: null })
    const newest = [...blobs].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]
    const r = await fetch(newest.url, { cache: 'no-store' })
    return NextResponse.json({ design: sanitize(await r.json()) })
  } catch { return NextResponse.json({ design: null }) }
}

export async function PUT(req: NextRequest) {
  const who = await identify(req)
  if (who.role !== 'owner') return NextResponse.json({ error: 'Owner only' }, { status: 403 })
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'Cloud storage is not configured here' }, { status: 503 })
  try {
    const d = sanitize(await req.json())
    const written = await put(`${PREFIX}.json`, JSON.stringify(d), { access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 0 })
    try {
      const { blobs } = await list({ prefix: PREFIX })
      await Promise.all(blobs.filter(b => b.url !== written.url).map(b => del(b.url).catch(() => {})))
    } catch { /* best effort */ }
    return NextResponse.json({ ok: true })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Save failed' }, { status: 500 }) }
}
