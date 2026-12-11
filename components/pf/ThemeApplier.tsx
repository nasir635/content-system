'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'

// Hex → rgba helper
export function rgba(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

// Pushes the active profile's palette into the CSS variables the whole app already uses
// (buttons, focus rings, active nav, page tint) plus --pf-* for the new screens.
export function ThemeApplier() {
  const profileId = useStore(s => s.profileId)
  useEffect(() => {
    const root = document.documentElement
    const p = getProfile(profileId)
    const vars = ['--primary', '--primary-hover', '--primary-soft', '--accent', '--bg', '--pf-primary', '--pf-dominant', '--pf-light', '--pf-dark', '--pf-a1', '--pf-a2']
    if (!p) { vars.forEach(v => root.style.removeProperty(v)); return }
    const { palette: c } = p
    root.style.setProperty('--primary', c.primary)
    root.style.setProperty('--primary-hover', rgba(c.primary, 0.86))
    root.style.setProperty('--primary-soft', rgba(c.primary, 0.1))
    root.style.setProperty('--accent', c.accent1)
    root.style.setProperty('--bg', rgba(c.light, 0.55))
    root.style.setProperty('--pf-primary', c.primary)
    root.style.setProperty('--pf-dominant', c.dominant)
    root.style.setProperty('--pf-light', c.light)
    root.style.setProperty('--pf-dark', c.dark)
    root.style.setProperty('--pf-a1', c.accent1)
    root.style.setProperty('--pf-a2', c.accent2)
  }, [profileId])
  return null
}
