import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/identity'
import { saveAccount, isActive, profileLimit, type Account } from '@/lib/accounts'
import { buildCustomProfile, customId, slugify, cleanHandle, cleanCategories, cleanQuestions, reservedHandles, type ProfileDef } from '@/lib/profiles'
import { purgeProfileData } from '@/lib/profileServer'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max)
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status })

async function member(req: NextRequest): Promise<{ a: Account } | { res: NextResponse }> {
  const who = await identify(req)
  if (who.role !== 'user') return { res: fail('Sign in first.', 401) }
  if (!isActive(who.account)) return { res: fail('Your subscription is not active.', 402) }
  return { a: who.account }
}

async function body(req: NextRequest): Promise<Record<string, unknown>> {
  try { return (await req.json()) ?? {} } catch { return {} }
}

/** Validates the fields shared by create and update. Returns an error string or the cleaned values. */
function fields(a: Account, b: Record<string, unknown>, selfId?: string) {
  const name = clean(b.name, 40)
  if (name.length < 2) return { error: 'Give the profile a name.' }
  const handle = cleanHandle(clean(b.handle, 40))
  if (handle && reservedHandles().includes(handle.toLowerCase())) return { error: 'That handle belongs to another workspace.' }
  if (handle && a.profiles.some(p => p.id !== selfId && p.handle.toLowerCase() === handle.toLowerCase())) return { error: 'You already use that handle on another profile.' }
  return {
    name, handle, tagline: clean(b.tagline, 90), theme: clean(b.theme, 20), primary: clean(b.primary, 7), font: clean(b.font, 80),
    categories: cleanCategories(b.categories), questions: cleanQuestions(b.questions),
  }
}

export async function GET(req: NextRequest) {
  const m = await member(req); if ('res' in m) return m.res
  return NextResponse.json({ ok: true, profiles: m.a.profiles, limit: profileLimit(m.a) })
}

export async function POST(req: NextRequest) {
  const m = await member(req); if ('res' in m) return m.res
  const a = m.a
  const limit = profileLimit(a)
  if (a.profiles.length >= limit) {
    return fail(a.plan === 'standard' ? `Standard includes ${limit} profiles. Upgrade to Premium ($5/month) for up to 9.` : `You have reached the maximum of ${limit} profiles.`, 403)
  }
  const f = fields(a, await body(req))
  if ('error' in f) return fail(f.error!, 400)
  const slug = slugify(f.name)
  let id = customId(a.id, slug)
  for (let n = 2; a.profiles.some(p => p.id === id); n++) id = customId(a.id, `${slug.slice(0, 17)}-${n}`)
  const profile = buildCustomProfile({ id, ...f })
  a.profiles.push(profile)
  await saveAccount(a)
  return NextResponse.json({ ok: true, profile })
}

// Edit: the id comes from ?id= and must already be in THIS account's list; it is never changed.
export async function PUT(req: NextRequest) {
  const m = await member(req); if ('res' in m) return m.res
  const a = m.a
  const id = req.nextUrl.searchParams.get('id')
  const cur = a.profiles.find(p => p.id === id)
  if (!cur) return fail('Not found', 404)
  const b = await body(req)
  const f = fields(a, b, cur.id)
  if ('error' in f) return fail(f.error!, 400)
  const keepColours = !f.theme && !f.primary
  const next: ProfileDef = buildCustomProfile({ id: cur.id, ...f, categories: f.categories.length ? f.categories : cur.categories })
  if (keepColours) { next.palette = cur.palette; if (!f.font) next.font = cur.font }
  // Keep platform links the member already filled in on the Connections page's profile definition.
  next.connections = cur.connections.map(c => c.platform === 'instagram' ? { ...c, handle: f.handle, url: f.handle ? `https://instagram.com/${f.handle}` : '' } : c)
  a.profiles = a.profiles.map(p => (p.id === cur.id ? next : p))
  await saveAccount(a)
  return NextResponse.json({ ok: true, profile: next })
}

export async function DELETE(req: NextRequest) {
  const m = await member(req); if ('res' in m) return m.res
  const a = m.a
  const id = req.nextUrl.searchParams.get('id')
  if (!a.profiles.some(p => p.id === id)) return fail('Not found', 404)
  a.profiles = a.profiles.filter(p => p.id !== id)
  await saveAccount(a)
  await purgeProfileData(id!)
  return NextResponse.json({ ok: true })
}
