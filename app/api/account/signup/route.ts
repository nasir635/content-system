import { NextRequest, NextResponse } from 'next/server'
import { getAccount, saveAccount, idFor, normEmail, isEmail, storageReady, limited, type Account, type Plan } from '@/lib/accounts'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const BANKS = ['alfalah', 'clearbank']
const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max)

// Public: request an account. The account stays "pending" (no login code) until the
// owner has seen the bank deposit and confirmed it by hand.
export async function POST(req: NextRequest) {
  if (!storageReady()) return NextResponse.json({ ok: false, error: 'Sign-ups are temporarily unavailable.' }, { status: 503 })
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'x'
  if (limited(`signup:${ip}`, 6, 60 * 60 * 1000)) return NextResponse.json({ ok: false, error: 'Too many attempts. Try again later.' }, { status: 429 })

  let b: Record<string, unknown> = {}
  try { b = await req.json() } catch { /* empty */ }
  const email = normEmail(clean(b.email, 254))
  const name = clean(b.name, 80)
  const ref = clean(b.ref, 120)
  const plan: Plan = b.plan === 'premium' ? 'premium' : 'standard'
  const bank = BANKS.includes(String(b.bank)) ? String(b.bank) : ''
  if (!isEmail(email)) return NextResponse.json({ ok: false, error: 'Enter a valid email address — your login code is sent there.' }, { status: 400 })
  if (name.length < 2) return NextResponse.json({ ok: false, error: 'Enter your name.' }, { status: 400 })
  if (!bank) return NextResponse.json({ ok: false, error: 'Choose which bank you paid into.' }, { status: 400 })
  if (ref.length < 3) return NextResponse.json({ ok: false, error: 'Add your payment reference (transaction ID, or sender name + date).' }, { status: 400 })
  if (b.accepted !== true) return NextResponse.json({ ok: false, error: 'Please accept the terms and disclaimer.' }, { status: 400 })

  const id = idFor(email)
  const now = new Date().toISOString()
  const payment = { id: crypto.randomUUID(), at: now, plan, bank, ref, status: 'submitted' as const }
  const existing = await getAccount(id)
  if (existing) {
    // Same email again: treat as another payment notification (renewal / upgrade). Reveal nothing.
    existing.payments.push(payment)
    existing.requestedPlan = plan
    await saveAccount(existing)
  } else {
    const a: Account = { id, email, name, status: 'pending', plan, requestedPlan: plan, payments: [payment], profiles: [], createdAt: now }
    await saveAccount(a)
  }
  return NextResponse.json({ ok: true })
}
