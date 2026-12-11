import { NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'

// Owner-only (everything under /api/admin is). Images for the Design Studio.
export const runtime = 'nodejs'
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) return NextResponse.json({ error: 'Images only (JPG, PNG, WebP, GIF, AVIF)' }, { status: 400 })
    if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: 'Max 8 MB' }, { status: 400 })
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60)
    const blob = await put(`design/img/${Date.now()}-${safe}`, file, { access: 'public' })
    return NextResponse.json({ url: blob.url })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Upload failed' }, { status: 500 }) }
}
