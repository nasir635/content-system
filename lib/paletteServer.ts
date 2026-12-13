import jpeg from 'jpeg-js'
import { readFeed } from './feedStore'
import { extractPalette } from './palette'
import type { AutoPalette } from './paletteStore'

// Reads the profile's most recent Instagram grid images (the thumbnails the sync stored) and builds the palette from them.
const MAX_IMAGES = 12
const PER_IMAGE = 2600          // pixels sampled per image

export const gridSig = (posts: { id: string; thumbnail?: string }[]) =>
  posts.filter(p => p.thumbnail && /^https?:/.test(p.thumbnail)).slice(0, 9).map(p => p.id).join('|')

async function samplesOf(url: string): Promise<number[] | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(9000), cache: 'no-store' })
    if (!r.ok) return null
    const buf = Buffer.from(await r.arrayBuffer())
    if (buf.length < 800 || buf.length > 4_000_000 || buf[0] !== 0xff || buf[1] !== 0xd8) return null     // JPEG only
    const img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 96 })
    const step = Math.max(1, Math.floor((img.width * img.height) / PER_IMAGE))
    const out: number[] = []
    for (let p = 0; p < img.width * img.height; p += step) out.push(img.data[p * 4], img.data[p * 4 + 1], img.data[p * 4 + 2])
    return out
  } catch { return null }
}

export async function extractFromFeed(profile: string): Promise<{ auto: AutoPalette } | { error: string }> {
  const feed = await readFeed(profile)
  const posts = feed.posts.filter(p => p.platform === 'instagram' && p.thumbnail && /^https?:/.test(p.thumbnail)).sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, MAX_IMAGES)
  if (posts.length < 3) return { error: 'Need at least 3 recent Instagram posts with pictures. Connect Instagram and sync first.' }
  const all: number[] = []
  let ok = 0
  for (const batch of [posts.slice(0, 6), posts.slice(6)]) {
    const got = await Promise.all(batch.map(p => samplesOf(p.thumbnail!)))
    for (const g of got) if (g) { for (let i = 0; i < g.length; i++) all.push(g[i]); ok++ }
  }
  if (ok < 3) return { error: 'Could not read the grid pictures (they may have expired). Sync Instagram again, then retry.' }
  const { palette, stats } = extractPalette(all)
  return { auto: { ...palette, sig: gridSig(posts), at: new Date().toISOString(), count: ok, hues: stats.hues, source: 'instagram' } }
}
