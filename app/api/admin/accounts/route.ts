import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/identity'
import { listAccounts, getAccount, saveAccount, deleteAccount, issueCode, publicView, addMonth, storageReady, type Plan } from '@/lib/accounts'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

async function guard(req: NextRequest) {
  const who = await identify(req)
  return who.role === 'owner' ? null : NextResponse.json({ error: 'Owner only' }, { status: 403 })
}

export async function GET(req: NextRequest) {
  const bad = await guard(req); if (bad) return bad
  if (!storageReady()) return NextResponse.json({ accounts: [], error: 'Storage is not connected.' })
  const all = await listAccounts()
  all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return NextResponse.json({ accounts: all.map(publicView) })
}

// Actions: confirm (mark deposit received → activate/extend + issue code), code (new code),
// suspend, reinstate, reject (latest deposit), setplan, delete.
export async function POST(req: NextRequest) {
  const bad = await guard(req); if (bad) return bad
  let b: { id?: string; action?: string; plan?: string; months?: number } = {}
  try { b = await req.json() } catch { /* empty */ }
  const a = await getAccount(String(b.id ?? ''))
  if (!a) return NextResponse.json({ ok: false, error: 'Account not found' }, { status: 404 })
  let code: string | undefined

  switch (b.action) {
    case 'confirm': {
      const plan: Plan = b.plan === 'premium' ? 'premium' : b.plan === 'standard' ? 'standard' : a.requestedPlan
      const months = Math.min(12, Math.max(1, Math.floor(b.months ?? 1)))
      const base = a.paidUntil && Date.parse(a.paidUntil) > Date.now() ? new Date(a.paidUntil) : new Date()
      a.plan = plan
      a.paidUntil = addMonth(base, months).toISOString()
      a.status = 'active'
      const last = [...a.payments].reverse().find(p => p.status === 'submitted')
      if (last) last.status = 'confirmed'
      if (!a.codeHash) code = issueCode(a)
      break
    }
    case 'code': code = issueCode(a); break
    case 'suspend': a.status = 'suspended'; break
    case 'reinstate': a.status = a.paidUntil ? 'active' : 'pending'; break
    case 'reject': { const last = [...a.payments].reverse().find(p => p.status === 'submitted'); if (last) last.status = 'rejected'; break }
    case 'setplan': a.plan = b.plan === 'premium' ? 'premium' : 'standard'; break
    case 'delete': await deleteAccount(a.id); return NextResponse.json({ ok: true })
    default: return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 })
  }
  await saveAccount(a)
  return NextResponse.json({ ok: true, code, account: publicView(a) })
}
