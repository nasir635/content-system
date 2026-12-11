import { NextRequest, NextResponse } from 'next/server'
import { getAccount, saveAccount, idFor, normEmail, checkCode, limited } from '@/lib/accounts'
import { signUser, USER_COOKIE, USER_MAX_AGE } from '@/lib/token'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const SECURE = process.env.NODE_ENV === 'production'

export async function POST(req: NextRequest) {
  if (!process.env.AUTH_SECRET) return NextResponse.json({ ok: false, error: 'Server is not configured.' }, { status: 500 })
  let b: { email?: string; code?: string } = {}
  try { b = await req.json() } catch { /* empty */ }
  const email = normEmail(String(b.email ?? ''))
  const code = String(b.code ?? '')
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'x'
  if (limited(`login:${ip}`, 20, 10 * 60 * 1000) || limited(`login:${email}`, 8, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Wait a few minutes and try again.' }, { status: 429 })
  }
  const fail = () => NextResponse.json({ ok: false, error: 'That email and access code do not match.' }, { status: 401 })
  if (!email || !code) return fail()

  const a = await getAccount(idFor(email))
  if (!a || !checkCode(a, code)) { await new Promise(r => setTimeout(r, 400)); return fail() }
  if (a.status === 'suspended') return NextResponse.json({ ok: false, error: 'This account is suspended. Contact support.' }, { status: 403 })

  a.lastLoginAt = new Date().toISOString()
  await saveAccount(a)
  const token = await signUser(a.id)
  if (!token) return NextResponse.json({ ok: false, error: 'Server is not configured.' }, { status: 500 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set(USER_COOKIE, token, { httpOnly: true, secure: SECURE, sameSite: 'lax', path: '/', maxAge: USER_MAX_AGE })
  res.cookies.set('cos_guest', '', { path: '/', maxAge: 0 })
  return res
}
