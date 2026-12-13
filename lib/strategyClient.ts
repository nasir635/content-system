import type { MetricSnapshot, PostRecord, ResearchItem } from './types'
import { kpis, scoreOf } from './analytics'
import { isMillionViral } from './viral'

/** Shrinks a screenshot to a small JPEG (base64, no prefix) so it fits in a request. */
export async function shrinkImage(file: File, maxDim = 1400, quality = 0.74): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not open the image')); i.src = url })
    const k = Math.min(1, maxDim / Math.max(img.width, img.height))
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', quality).replace(/^data:image\/jpeg;base64,/, '')
  } finally { URL.revokeObjectURL(url) }
}

/** The compact summary of a profile's numbers that /api/strategy turns into a strategy. */
export function strategyContext(metrics: MetricSnapshot[], posts: PostRecord[], research: (ResearchItem & { status?: string })[]) {
  const k = kpis(metrics, posts, 'all', 30)
  const byType = new Map<string, number[]>()
  posts.slice(0, 60).forEach(x => byType.set(x.type, [...(byType.get(x.type) ?? []), scoreOf(x)]))
  return {
    last30Days: k,
    snapshots: metrics.slice(-8).map(m => ({ date: m.date, platform: m.platform, followers: m.followers, reach: m.reach, views: m.views, interactions: m.interactions, profileVisits: m.profileVisits, newFollowers: m.newFollowers, saves: m.saves, shares: m.shares })),
    topPosts: [...posts].sort((a, b) => scoreOf(b) - scoreOf(a)).slice(0, 6).map(x => ({ type: x.type, postedAt: x.postedAt.slice(0, 10), views: x.views, likes: x.likes, comments: x.comments, shares: x.shares, saves: x.saves, caption: (x.caption ?? '').slice(0, 90) })),
    formats: [...byType.entries()].map(([type, v]) => ({ type, posts: v.length, avgScore: Math.round(v.reduce((a, b) => a + b, 0) / v.length) })),
    viralInNiche: research.filter(isMillionViral).slice(0, 6).map(r => `${r.title} (${r.stats})`),
    recentIdeas: research.filter(r => r.type !== 'viral').slice(0, 6).map(r => `${r.type}: ${r.title}`),
  }
}
