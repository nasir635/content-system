import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/identity'
import { publicView, LIMITS } from '@/lib/accounts'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const who = await identify(req)
  if (who.role === 'user') {
    const a = publicView(who.account)
    return NextResponse.json({
      role: 'user', email: a.email, name: a.name, plan: a.plan, status: a.status, active: a.active,
      paidUntil: a.paidUntil ?? null, limit: a.limit, profiles: a.profiles, payments: a.payments.slice(-5).reverse(),
    })
  }
  if (who.role === 'owner') return NextResponse.json({ role: 'owner', limit: LIMITS.premium })
  return NextResponse.json({ role: who.role })
}
