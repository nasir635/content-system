'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { loadSession } from '@/lib/session'
import { getProfile, DEMO_ID } from '@/lib/profiles'

let started = false
const ACTIVE = 'cos-active-profile'

export function StoreHydrator() {
  const hydrate = useStore(s => s.hydrate)
  useEffect(() => {
    if (started) return
    started = true
    ;(async () => {
      // Learn who is signed in first: member profiles must be registered before the active one is restored.
      const s = await loadSession()
      try {
        const cur = localStorage.getItem(ACTIVE)
        if (s.role === 'guest') localStorage.setItem(ACTIVE, DEMO_ID)
        else if (s.role === 'none') localStorage.removeItem(ACTIVE)
        else if (cur && (cur === DEMO_ID || !getProfile(cur) || (s.role === 'user' && !s.profiles.some(p => p.id === cur)))) localStorage.removeItem(ACTIVE)
      } catch { /* ignore */ }
      hydrate()
    })()
  }, [hydrate])
  return null
}
