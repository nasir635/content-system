// Colour theory for profile palettes: read the dominant hues of an Instagram grid and build a rich, readable palette.
// Pure functions (no I/O) so the same code can run on the server and in the browser.

export interface Pal { primary: string; dominant: string; light: string; dark: string; accent1: string; accent2: string; names: [string, string, string, string, string] }

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
  if (mx === mn) return [0, 0, l]
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
export function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}
export function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').padStart(6, '0'), 16)
  return rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255)
}
const lum = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}
export const contrastRatio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

const FAMILIES: [number, string][] = [[15, 'Crimson'], [32, 'Terracotta'], [46, 'Amber'], [62, 'Gold'], [95, 'Olive'], [150, 'Forest'], [180, 'Teal'], [202, 'Lagoon'], [228, 'Azure'], [258, 'Indigo'], [288, 'Violet'], [322, 'Plum'], [346, 'Rose'], [361, 'Crimson']]
export const hueName = (h: number) => (FAMILIES.find(([m]) => ((h % 360) + 360) % 360 < m) ?? FAMILIES[0])[1]

/** A hue is "far" from another when they are more than `gap` degrees apart on the colour wheel. */
const hueDist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

export interface GridStats { hues: number[]; neutralShare: number; meanLightness: number; samples: number }

/**
 * samples: flat RGB bytes [r,g,b,r,g,b,...] taken from the grid's images.
 * Result stays in rich shades: saturation never drops below a floor, lightness is held in a readable band,
 * and the primary always has at least 4.5:1 contrast under white text.
 */
export function extractPalette(samples: ArrayLike<number>): { palette: Pal; stats: GridStats } {
  const B = 24, hist = new Array(B).fill(0), sat = new Array(B).fill(0), sinS = new Array(B).fill(0), cosS = new Array(B).fill(0)
  let n = 0, neutral = 0, lSum = 0, nh = 0, nx = 0, ny = 0
  for (let i = 0; i + 2 < samples.length; i += 3) {
    const [h, s, l] = rgbToHsl(samples[i], samples[i + 1], samples[i + 2])
    n++; lSum += l
    if (l < 0.05 || l > 0.97) { neutral++; continue }
    if (s < 0.14) { neutral++; const w = 1 - Math.abs(2 * l - 1); nx += Math.cos(h * Math.PI / 180) * w * s; ny += Math.sin(h * Math.PI / 180) * w * s; nh += w * s; continue }
    const w = s * (1 - Math.abs(2 * l - 1))          // vivid, mid-tone pixels count most
    const b = Math.floor(h / (360 / B)) % B
    hist[b] += w; sat[b] += w * s; sinS[b] += w * Math.sin(h * Math.PI / 180); cosS[b] += w * Math.cos(h * Math.PI / 180)
  }
  const total = hist.reduce((a, b) => a + b, 0)
  const meanL = n ? lSum / n : 0.5
  const neutralShare = n ? neutral / n : 1
  const smooth = hist.map((v, i) => v + 0.5 * (hist[(i + 1) % B] + hist[(i + B - 1) % B]))
  const hueAt = (b: number) => { const s0 = sinS[b] + sinS[(b + 1) % B] + sinS[(b + B - 1) % B], c0 = cosS[b] + cosS[(b + 1) % B] + cosS[(b + B - 1) % B]; return ((Math.atan2(s0, c0) * 180 / Math.PI) + 360) % 360 }
  const satAt = (b: number) => { const w = hist[b] + hist[(b + 1) % B] + hist[(b + B - 1) % B]; return w ? (sat[b] + sat[(b + 1) % B] + sat[(b + B - 1) % B]) / w : 0.5 }

  const picks: { h: number; s: number }[] = []
  const used = new Array(B).fill(false)
  let top = 0
  for (let k = 0; k < 3; k++) {
    let best = -1, bv = 0
    smooth.forEach((v, i) => { if (!used[i] && v > bv) { bv = v; best = i } })
    if (best < 0 || bv <= 0) break
    if (k === 0) top = bv
    else if (bv < 0.15 * top) break            // a minor hue is not worth an accent
    picks.push({ h: hueAt(best), s: satAt(best) })
    for (let d = -2; d <= 2; d++) used[(best + d + B) % B] = true   // keep the next pick about 40+ degrees away
  }

  // Almost no colour in the grid (black and white, film grain): take the warmth of the neutrals and stay rich.
  const greyGrid = total < 0.02 * n || !picks.length
  let h1: number, s1: number
  if (greyGrid) { h1 = nh > 0 ? ((Math.atan2(ny, nx) * 180 / Math.PI) + 360) % 360 : 215; s1 = 0.5 }
  else { h1 = picks[0].h; s1 = picks[0].s }

  // Mood: dark grids get a slightly lighter primary so it still glows; bright grids a deeper one.
  const pl = clamp(0.4 + (0.45 - meanL) * 0.14, 0.34, 0.46)
  let primary = hslToHex(h1, clamp(s1 * 1.12, 0.52, 0.84), pl)
  for (let i = 0, l = pl; contrastRatio(primary, '#FFFFFF') < 4.5 && i < 20; i++) { l -= 0.02; primary = hslToHex(h1, clamp(s1 * 1.12, 0.52, 0.84), Math.max(0.2, l)) }

  // Accents stay in the same rich family as the primary: slightly deeper, never neon.
  const accent = (p: { h: number; s: number } | undefined, fallbackShift: number, l: number) => {
    let h = p ? p.h : h1 + fallbackShift
    if (hueDist(h, h1) < 24) h = h1 + 32                       // never the same colour twice
    return hslToHex(h, clamp((p?.s ?? 0.6) * 0.95, 0.46, 0.72), l)
  }
  const second = picks[1], third = picks[2]
  const accent1 = accent(second, h1 > 18 && h1 < 110 ? -28 : 30, 0.47)   // warm hues lean toward brick/rust, not neon yellow                         // analogous when the grid has a single colour family
  const accent2 = accent(third, second ? 168 : 150, 0.42)          // split-complement: contrast that still feels related
  const palette: Pal = {
    primary, dominant: primary,
    light: hslToHex(h1, 0.32, 0.94),
    dark: hslToHex(h1, 0.4, 0.09),
    accent1, accent2,
    names: [`Rich ${hueName(h1)}`, `${hueName(h1)} Mist`, `${hueName(h1)} Ink`, hueName(hexToHsl(accent1)[0]), hueName(hexToHsl(accent2)[0])],
  }
  return { palette, stats: { hues: picks.map(p => Math.round(p.h)), neutralShare: Math.round(neutralShare * 100) / 100, meanLightness: Math.round(meanL * 100) / 100, samples: n } }
}

export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s)
/** A palette from user input: hex colours only, names regenerated from the hues. */
export function cleanPalette(x: unknown): Pal | null {
  const o = (x ?? {}) as Record<string, unknown>
  const keys = ['primary', 'dominant', 'light', 'dark', 'accent1', 'accent2'] as const
  if (!keys.every(k => isHex(o[k]))) return null
  const v = Object.fromEntries(keys.map(k => [k, String(o[k]).toLowerCase()])) as Record<(typeof keys)[number], string>
  return { ...v, names: [`${hueName(hexToHsl(v.dominant)[0])}`, `${hueName(hexToHsl(v.light)[0])} Light`, `${hueName(hexToHsl(v.dark)[0])} Dark`, hueName(hexToHsl(v.accent1)[0]), hueName(hexToHsl(v.accent2)[0])] }
}
