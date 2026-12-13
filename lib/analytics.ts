import { useMemo } from 'react'
import { isMillionViral } from './viral'
import { useStore } from './store'
import type { MetricSnapshot, Platform, PostRecord, ResearchItem, ResearchStatus } from './types'
import { addDays, todayKey } from './dates'

/** Feed (server-fetched) + manually logged data, merged and sorted. */
export function useMerged() {
  const feed = useStore(s => s.feed)
  const metricsM = useStore(s => s.metrics)
  const postsM = useStore(s => s.posts)
  const researchM = useStore(s => s.research)
  const rState = useStore(s => s.researchState)
  const cats = useStore(s => s.categories)
  return useMemo(() => {
    const byKey = <T,>(xs: T[], k: (x: T) => string) => [...new Map(xs.map(x => [k(x), x])).values()]
    const metrics = byKey<MetricSnapshot>([...feed.metrics, ...metricsM], m => `${m.platform}|${m.date}`).sort((a, b) => a.date.localeCompare(b.date))
    const posts = byKey<PostRecord>([...feed.posts, ...postsM], p => `${p.platform}|${p.id}`).sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    const names = new Set(cats.map(c => c.name.trim().toLowerCase()))
    // Research follows the profile's current categories: items from a category that was removed or renamed drop out of view.
    const current = (r: ResearchItem) => !r.category || r.category === 'General' || names.has(r.category.trim().toLowerCase())
    const research = byKey<ResearchItem>([...feed.research, ...researchM], r => r.id).filter(current)
      .map(r => ({ ...r, status: (rState[r.id] ?? (isMillionViral(r) ? 'saved' : 'new')) as ResearchStatus }))
      .sort((a, b) => b.date.localeCompare(a.date))
    return { metrics, posts, research, feedUpdatedAt: feed.updatedAt }
  }, [feed, metricsM, postsM, researchM, rState, cats])
}

export const sum = (xs: (number | undefined)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0)
const has = (xs: (number | undefined)[]) => xs.some(x => x !== undefined)

export interface Kpis {
  followers?: number; netFollowers?: number; reach?: number; views?: number; profileVisits?: number
  interactions?: number; engagementRate?: number; posts: number; avgViews?: number; saves?: number; shares?: number
  accountsEngaged?: number; websiteClicks?: number; followRate?: number
  hasData: boolean
}

export function kpis(metrics: MetricSnapshot[], posts: PostRecord[], platform: Platform | 'all', days: number): Kpis {
  const from = addDays(todayKey(), -days)
  const m = metrics.filter(x => platform === 'all' || x.platform === platform)
  const inRange = m.filter(x => x.date >= from)
  const p = posts.filter(x => (platform === 'all' || x.platform === platform) && x.postedAt.slice(0, 10) >= from)

  // Followers: sum of each platform's latest value; net = latest − earliest-in-range (per platform).
  const platforms = [...new Set(m.map(x => x.platform))]
  let followers: number | undefined, net: number | undefined
  for (const pl of platforms) {
    const series = m.filter(x => x.platform === pl && x.followers !== undefined)
    if (!series.length) continue
    const last = series[series.length - 1]
    const baseline = series.find(x => x.date >= from) ?? series[0]
    followers = (followers ?? 0) + (last.followers ?? 0)
    net = (net ?? 0) + ((last.followers ?? 0) - (baseline.followers ?? 0))
  }
  // Period totals (reach etc.): take the latest snapshot per platform inside the range.
  const latestPer = platforms.map(pl => [...inRange].reverse().find(x => x.platform === pl)).filter(Boolean) as MetricSnapshot[]
  const pick = (f: keyof MetricSnapshot) => { const v = latestPer.map(x => x[f] as number | undefined); return has(v) ? sum(v) : undefined }
  const reach = pick('reach'), views = pick('views'), interactions = pick('interactions')
  const postViews = p.map(x => x.views ?? x.reach)
  return {
    followers, netFollowers: net, reach, views, interactions,
    profileVisits: pick('profileVisits'), accountsEngaged: pick('accountsEngaged'), websiteClicks: pick('websiteClicks'),
    saves: pick('saves'), shares: pick('shares'),
    engagementRate: reach && interactions !== undefined ? (interactions / reach) * 100 : undefined,
    followRate: pick('profileVisits') && inRange.length ? (sum(inRange.map(x => x.newFollowers)) / (pick('profileVisits') as number)) * 100 : undefined,
    posts: p.length,
    avgViews: has(postViews) ? sum(postViews) / postViews.filter(x => x !== undefined).length : undefined,
    hasData: m.length > 0 || p.length > 0,
  }
}

export function followerSeries(metrics: MetricSnapshot[], platform: Platform | 'all', days: number) {
  const from = addDays(todayKey(), -days)
  const rows = metrics.filter(x => x.followers !== undefined && x.date >= from && (platform === 'all' || x.platform === platform))
  const byDate = new Map<string, number>()
  if (platform === 'all') {
    // carry each platform's last value forward so the total line is continuous
    const pls = [...new Set(rows.map(r => r.platform))]
    const dates = [...new Set(rows.map(r => r.date))].sort()
    const last: Record<string, number> = {}
    for (const d of dates) {
      rows.filter(r => r.date === d).forEach(r => { last[r.platform] = r.followers! })
      byDate.set(d, pls.reduce((a, p) => a + (last[p] ?? 0), 0))
    }
  } else rows.forEach(r => byDate.set(r.date, r.followers!))
  return [...byDate.entries()].map(([date, value]) => ({ date, value }))
}

export function engagementOf(p: PostRecord) { return (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) + (p.saves ?? 0) }
export function scoreOf(p: PostRecord) { return p.views ?? p.reach ?? engagementOf(p) }
