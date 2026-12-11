import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/identity'
import { saveAccount, isActive, profileLimit } from '@/lib/accounts'
import { buildCustomProfile } from '@/lib/profiles'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max)

export async function POST(req: NextRequest) {
  const who = await identify(req)
  if (who.role !== 'user') return NextResponse.json({ ok: false, error: 'Sign in first.' }, { status: 401 })
  const a = who.account
  if (!isActive(a)) return NextResponse.json({ ok: false, error: 'Your subscription is not active.' }, { status: 402 })
  const limit = profileLimit(a)
  if (a.profiles.length >= limit) {
    return NextResponse.json({ ok: false, error: a.plan === 'standard'
      ? `Standard includes ${limit} profiles. Upgrade to Premium ($5/month) for up to 9.` : `You have reached the maximum of ${limit} profiles.` }, { status: 403 })
  }
  let b: Record<string, unknown> = {}
  try { b = await req.json() } catch { /* empty */ }
  const name = clean(b.name, 40)
  if (name.length < 2) return NextResponse.json({ ok: false, error: 'Give the profile a name.' }, { status: 400 })

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 18) || 'profile'
  let id = `${a.id.slice(0, 8)}-${slug}`
  for (let n = 2; a.profiles.some(p => p.id === id); n++) id = `${a.id.slice(0, 8)}-${slug.slice(0, 15)}-${n}`
  const profile = buildCustomProfile({
    id, name, handle: clean(b.handle, 40).replace(/^@/, ''), tagline: clean(b.tagline, 90),
    theme: clean(b.theme, 20), primary: clean(b.primary, 7), font: clean(b.font, 80),
  })
  a.profiles.push(profile)
  await saveAccount(a)
  return NextResponse.json({ ok: true, profile })
}

export async function DELETE(req: NextRequest) {
  const who = await identify(req)
  if (who.role !== 'user') return NextResponse.json({ ok: false, error: 'Sign in first.' }, { status: 401 })
  const id = req.nextUrl.searchParams.get('id')
  const a = who.account
  if (!a.profiles.some(p => p.id === id)) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 })
  a.profiles = a.profiles.filter(p => p.id !== id)
  await saveAccount(a)
  return NextResponse.json({ ok: true })
}
