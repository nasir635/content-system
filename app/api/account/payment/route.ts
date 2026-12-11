import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/identity'
import { saveAccount, type Plan } from '@/lib/accounts'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// A signed-in member tells the owner about a new deposit (renewal or upgrade).
export async function POST(req: NextRequest) {
  const who = await identify(req)
  if (who.role !== 'user') return NextResponse.json({ ok: false, error: 'Sign in first.' }, { status: 401 })
  let b: { plan?: string; bank?: string; ref?: string } = {}
  try { b = await req.json() } catch { /* empty */ }
  const ref = String(b.ref ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 120)
  const bank = ['alfalah', 'clearbank'].includes(String(b.bank)) ? String(b.bank) : ''
  const plan: Plan = b.plan === 'premium' ? 'premium' : 'standard'
  if (ref.length < 3 || !bank) return NextResponse.json({ ok: false, error: 'Choose the bank and add your payment reference.' }, { status: 400 })
  const a = who.account
  a.payments.push({ id: crypto.randomUUID(), at: new Date().toISOString(), plan, bank, ref, status: 'submitted' })
  a.requestedPlan = plan
  await saveAccount(a)
  return NextResponse.json({ ok: true })
}
