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

// One foggy teal-grey glass system shared by every profile. A profile contributes only its data colours (--pf-*).
export function themeVars(p: ProfileDef): Record<string, string> {
  const c = p.palette
  const accent = '#2F7C8E'
  return {
    '--primary': accent, '--primary-hover': '#266B7B', '--primary-soft': 'rgba(47,124,142,0.14)', '--accent': accent,
    '--accent-2': readableAccent(c.accent1, '#FFFFFF', 3),
    '--bg': '#9FB7C0', '--bg-soft': 'rgba(255,255,255,0.35)', '--bg-soft2': 'rgba(255,255,255,0.28)',
    '--card': 'rgba(255,255,255,0.62)', '--topbar': 'rgba(190,210,217,0.55)',
    '--border': 'rgba(255,255,255,0.6)', '--border-strong': 'rgba(11,37,48,0.22)',
    '--text': '#0B2530', '--text-2': '#23424E', '--muted': '#223F4A', '--faint': '#2E4C58',
    '--side-bg': 'rgba(255,255,255,0.26)', '--side-fg': '#0B2530', '--side-muted': '#223F4A', '--side-line': 'rgba(255,255,255,0.55)',
    '--font-display': "var(--font-outfit), var(--font-inter), -apple-system, 'Segoe UI', sans-serif", '--grain': 'none',
    '--pf-primary': mix(c.primary, '#0B2530', 0.0), '--pf-dominant': c.dominant, '--pf-light': c.light, '--pf-dark': c.dark, '--pf-a1': c.accent1, '--pf-a2': c.accent2,
  }
}
