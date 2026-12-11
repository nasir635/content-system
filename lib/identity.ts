import type { NextRequest } from 'next/server'
import { getAccount, isActive, type Account } from './accounts'
import { verifyUser, USER_COOKIE, GUEST_COOKIE, OWNER_COOKIE } from './token'

export type Identity =
  | { role: 'owner' }
  | { role: 'user'; uid: string; account: Account }
  | { role: 'guest' }
  | { role: 'none' }

export async function identify(req: NextRequest): Promise<Identity> {
  const secret = process.env.AUTH_SECRET
  const owner = req.cookies.get(OWNER_COOKIE)?.value
  if (secret && owner === secret) return { role: 'owner' }
  const uid = await verifyUser(req.cookies.get(USER_COOKIE)?.value)
  if (uid) {
    const account = await getAccount(uid)
    if (account) return { role: 'user', uid, account }
  }
  if (req.cookies.get(GUEST_COOKIE)?.value) return { role: 'guest' }
  return { role: 'none' }
}

/** May this identity read/write the given profile's data? */
export function profileAccess(who: Identity, profile: string): { ok: true } | { ok: false; status: number; error: string } {
  if (who.role === 'owner') return { ok: true }
  if (who.role === 'user') {
    if (!isActive(who.account)) return { ok: false, status: 402, error: 'Subscription inactive' }
    if (!who.account.profiles.some(p => p.id === profile)) return { ok: false, status: 403, error: 'Not your profile' }
    return { ok: true }
  }
  return { ok: false, status: 401, error: 'Unauthorized' }
}
