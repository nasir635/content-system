import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
const SECURE = process.env.NODE_ENV === 'production'

// Clears every kind of session (member, owner, guest).
export async function POST() {
  const res = NextResponse.json({ ok: true })
  for (const name of ['cos_user', 'cos_session', 'cos_guest'])
    res.cookies.set(name, '', { httpOnly: name !== 'cos_guest', secure: SECURE, sameSite: 'lax', path: '/', maxAge: 0 })
  return res
}
