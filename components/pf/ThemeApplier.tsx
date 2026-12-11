'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { getProfile, mix } from '@/lib/profiles'

export function rgba(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

// Subtle paper grain — gives flat colour a printed, tactile feel without gradients or glow.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.07'/%3E%3C/svg%3E")`

const VARS = ['--primary', '--primary-hover', '--primary-soft', '--accent', '--bg', '--bg-soft', '--bg-soft2', '--card', '--topbar', '--border', '--border-strong',
  '--text', '--text-2', '--muted', '--faint', '--side-bg', '--side-fg', '--side-muted', '--side-line', '--font-display', '--grain',
  '--pf-primary', '--pf-dominant', '--pf-light', '--pf-dark', '--pf-a1', '--pf-a2']

// Pushes the active profile's palette into the CSS variables the whole app uses.
// 60 / 30 / 10: light neutral = page, dark neutral = type + sidebar, dominant/accents = colour moments.
export function ThemeApplier() {
  const profileId = useStore(s => s.profileId)
  useEffect(() => {
    const root = document.documentElement
    const p = getProfile(profileId)
    if (!p) { VARS.forEach(v => root.style.removeProperty(v)); return }
    const { palette: c } = p
    const bg = mix(c.light, c.dark, 0.035)
    const set: Record<string, string> = {
      '--primary': c.primary, '--primary-hover': mix(c.primary, '#000000', 0.12), '--primary-soft': rgba(c.primary, 0.12), '--accent': c.accent1,
      '--bg': bg, '--bg-soft': mix(c.light, '#ffffff', 0.35), '--bg-soft2': mix(c.light, c.dark, 0.08),
      '--card': mix(c.light, '#ffffff', 0.62), '--topbar': rgba(bg, 0.94),
      '--border': mix(bg, c.dark, 0.14), '--border-strong': mix(bg, c.dark, 0.26),
      '--text': c.dark, '--text-2': mix(c.dark, bg, 0.28), '--muted': mix(c.dark, bg, 0.5), '--faint': mix(c.dark, bg, 0.66),
      '--side-bg': c.dark, '--side-fg': mix(c.light, c.dark, 0.18), '--side-muted': mix(c.light, c.dark, 0.55), '--side-line': rgba(c.light, 0.12),
      '--font-display': p.font, '--grain': GRAIN,
      '--pf-primary': c.primary, '--pf-dominant': c.dominant, '--pf-light': c.light, '--pf-dark': c.dark, '--pf-a1': c.accent1, '--pf-a2': c.accent2,
    }
    Object.entries(set).forEach(([k, v]) => root.style.setProperty(k, v))
  }, [profileId])
  return null
}
