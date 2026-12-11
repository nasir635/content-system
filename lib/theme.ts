import { mix, type ProfileDef } from './profiles'

export function rgba(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

// WCAG relative luminance / contrast, used so an accent is always readable as text and under white button labels.
function lum(hex: string) {
  const h = hex.replace('#', '')
  const n = parseInt(h, 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
export function readableAccent(hex: string, against = '#FFFFFF', min = 4.6) {
  let c = hex, i = 0
  while (contrast(c, against) < min && i++ < 20) c = mix(c, '#000000', 0.08)
  return c
}

// Kept for API compatibility: the redesign no longer uses a paper texture.
export const GRAIN = 'none'

export const THEME_VARS = ['--primary', '--primary-hover', '--primary-soft', '--accent', '--bg', '--bg-soft', '--bg-soft2', '--card', '--topbar', '--border', '--border-strong',
  '--text', '--text-2', '--muted', '--faint', '--side-bg', '--side-fg', '--side-muted', '--side-line', '--font-display', '--grain',
  '--pf-primary', '--pf-dominant', '--pf-light', '--pf-dark', '--pf-a1', '--pf-a2', '--accent-2']

// One quiet neutral system shared by every profile (canvas / surface / ink / stroke).
// A profile contributes a controlled accent plus a barely-there tint of its own light and dark neutrals.
export function themeVars(p: ProfileDef): Record<string, string> {
  const c = p.palette
  const accent = readableAccent(c.primary, '#FFFFFF', 5.6)
  const canvas = mix('#F7F7F5', c.light, 0.35)
  const ink = mix('#20211F', c.dark, 0.3)
  return {
    '--primary': accent, '--primary-hover': mix(accent, '#000000', 0.14), '--primary-soft': rgba(accent, 0.09), '--accent': accent,
    '--accent-2': readableAccent(c.accent1, '#FFFFFF', 3),
    '--bg': canvas, '--bg-soft': mix(canvas, '#FFFFFF', 0.55), '--bg-soft2': mix(canvas, ink, 0.06),
    '--card': '#FFFFFF', '--topbar': rgba(canvas, 0.86),
    '--border': mix(canvas, ink, 0.12), '--border-strong': mix(canvas, ink, 0.2),
    '--text': ink, '--text-2': mix(ink, '#FFFFFF', 0.2), '--muted': mix(ink, '#FFFFFF', 0.28), '--faint': mix(ink, '#FFFFFF', 0.3),
    '--side-bg': mix(canvas, '#FFFFFF', 0.5), '--side-fg': ink, '--side-muted': mix(ink, '#FFFFFF', 0.28), '--side-line': mix(canvas, ink, 0.12),
    '--font-display': "var(--font-inter), -apple-system, 'Segoe UI', sans-serif", '--grain': 'none',
    '--pf-primary': accent, '--pf-dominant': accent, '--pf-light': c.light, '--pf-dark': c.dark, '--pf-a1': c.accent1, '--pf-a2': c.accent2,
  }
}
