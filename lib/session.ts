'use client'
import { create } from 'zustand'
import { registerProfiles, type ProfileDef } from './profiles'

export interface PaymentRow { id: string; at: string; plan: 'standard' | 'premium'; bank: string; ref: string; status: 'submitted' | 'confirmed' | 'rejected' }

export interface Session {
  loaded: boolean
  role: 'none' | 'owner' | 'user' | 'guest'
  email?: string
  name?: string
  plan?: 'standard' | 'premium'
  status?: 'pending' | 'active' | 'suspended'
  active: boolean
  paidUntil?: string | null
  limit: number
  profiles: ProfileDef[]
  payments: PaymentRow[]
}

const EMPTY: Session = { loaded: false, role: 'none', active: false, limit: 0, profiles: [], payments: [] }
export const useSession = create<Session>()(() => EMPTY)

export async function loadSession(): Promise<Session> {
  try {
    const r = await fetch('/api/me', { cache: 'no-store' })
    const j = await r.json()
    const s: Session = {
      loaded: true, role: j.role ?? 'none', email: j.email, name: j.name, plan: j.plan, status: j.status,
      active: j.role === 'owner' || (j.role === 'user' && !!j.active), paidUntil: j.paidUntil, limit: j.limit ?? 0,
      profiles: j.profiles ?? [], payments: j.payments ?? [],
    }
    registerProfiles(s.profiles)
    useSession.setState(s)
    return s
  } catch {
    useSession.setState({ ...EMPTY, loaded: true })
    return useSession.getState()
  }
}

/** Ends any session on this device and wipes the local copies of workspace data. */
export async function signOut() {
  try { await fetch('/api/account/logout', { method: 'POST' }) } catch { /* offline */ }
  try {
    Object.keys(localStorage).filter(k => k.startsWith('content-system-store') || k === 'cos-active-profile').forEach(k => localStorage.removeItem(k))
  } catch { /* ignore */ }
  window.location.href = '/'
}

export function startGuest() {
  document.cookie = 'cos_guest=1; path=/; max-age=86400; samesite=lax'
  try { localStorage.setItem('cos-active-profile', 'demo') } catch { /* ignore */ }
}
