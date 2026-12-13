'use client'
import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'
import { getProfile } from '@/lib/profiles'
import { themeVars, THEME_VARS } from '@/lib/theme'
import { usePaletteRev } from '@/lib/paletteClient'

export { rgba } from '@/lib/theme'

// Pushes the active profile's palette into the CSS variables the whole app uses.
// `off` (standalone screens like login/landing) clears them so those pages use their own look.
export function ThemeApplier({ off }: { off?: boolean }) {
  const profileId = useStore(s => s.profileId)
  const custom = useSession(s => s.profiles)
  const rev = usePaletteRev(s => s.rev)
  const wash = usePaletteRev(s => s.wash)
  const [washOn, setWashOn] = useState<string | null>(null)
  useEffect(() => {
    const root = document.documentElement
    const p = off ? null : getProfile(profileId)
    THEME_VARS.forEach(v => root.style.removeProperty(v))
    if (!p) return
    Object.entries(themeVars(p)).forEach(([k, v]) => root.style.setProperty(k, v))
  }, [profileId, custom, off, rev])
  // A soft colour wash when the palette changes, so the new colours arrive like a scene change, not a flicker.
  useEffect(() => {
    if (!wash || off) return
    setWashOn(wash.color)
    const t = setTimeout(() => setWashOn(null), 2400)
    return () => clearTimeout(t)
  }, [wash, off])
  return washOn ? <div key={wash?.key} className="palette-wash" aria-hidden style={{ ['--wash' as string]: washOn }} /> : null
}
