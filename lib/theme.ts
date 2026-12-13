import { mix, type ProfileDef } from './profiles'
import { hexToHsl, hslToHex } from './palette'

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
  const base: Record<string, string> = {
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
  if (!p.themed) return base
  // Palette from the Instagram grid (or the user's own). Colour goes into buttons, highlights and the soft page tint;
  // reading text stays a near-neutral ink, checked against the page so it is always crisp (never a saturated brown).
  const [h, sat] = hexToHsl(c.primary)
  const prim = readableAccent(c.primary, '#FFFFFF', 4.6)
  const bg = hslToHex(h, Math.min(0.14, Math.max(0.06, sat * 0.2)), 0.77)      // soft, light, low-saturation fog
  const ink = (l: number, s2: number, min: number) => {                         // darken until it clears `min`:1 on the page tint
    let lo = l, col = hslToHex(h, s2, lo)
    for (let i = 0; i < 30 && contrast(col, bg) < min; i++) { lo = Math.max(0.03, lo - 0.01); col = hslToHex(h, s2, lo) }
    return col
  }
  const text = ink(0.08, 0.1, 10), text2 = ink(0.16, 0.09, 8), muted = ink(0.2, 0.08, 7), faint = ink(0.25, 0.07, 6)
  return {
    ...base,
    '--primary': prim, '--primary-hover': mix(prim, '#000000', 0.14), '--primary-soft': rgba(prim, 0.14), '--accent': prim,
    '--bg': bg, '--topbar': rgba(hslToHex(h, 0.1, 0.88), 0.6),
    '--text': text, '--text-2': text2, '--muted': muted, '--faint': faint,
    '--side-fg': text, '--side-muted': muted,
    '--pf-primary': prim, '--pf-dark': hslToHex(h, 0.12, 0.1), '--pf-light': hslToHex(h, 0.1, 0.96),
    '--accent-2': readableAccent(c.accent1, '#FFFFFF', 3),
  }
}
