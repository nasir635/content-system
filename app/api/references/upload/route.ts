import { NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { identify } from '@/lib/identity'
import { isActive } from '@/lib/accounts'

export const runtime = 'nodejs'

// Uploads are filed under the uploader's own folder; only the owner or an active member may upload.
export async function POST(req: NextRequest) {
  const who = await identify(req)
  if (who.role !== 'owner' && !(who.role === 'user' && isActive(who.account))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const folder = who.role === 'owner' ? 'references' : `references/u-${who.uid}`
  try {
    const form = await req.formData()
    const file = form.get('file') as File
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })
    const safe = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80)
    const blob = await put(`${folder}/${Date.now()}-${safe}`, file, { access: 'public' })
    return NextResponse.json({ url: blob.url })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Upload failed'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
