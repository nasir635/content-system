'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'
import { getProfile } from '@/lib/profiles'
import { themeVars, THEME_VARS } from '@/lib/theme'

export { rgba } from '@/lib/theme'

// Pushes the active profile's palette into the CSS variables the whole app uses.
// `off` (standalone screens like login/landing) clears them so those pages use their own look.
export function ThemeApplier({ off }: { off?: boolean }) {
  const profileId = useStore(s => s.profileId)
  const custom = useSession(s => s.profiles)
  useEffect(() => {
    const root = document.documentElement
    const p = off ? null : getProfile(profileId)
    THEME_VARS.forEach(v => root.style.removeProperty(v))
    if (!p) return
    Object.entries(themeVars(p)).forEach(([k, v]) => root.style.setProperty(k, v))
  }, [profileId, custom, off])
  return null
}
