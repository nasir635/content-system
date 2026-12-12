import type { MetricSnapshot, PostRecord, FeedData } from './types'
import { envKey } from './profiles'
import { mergeFeed } from './feedStore'
import { syncWindsor } from './windsor'
import { getIgConn } from './connect'

// Pulls real account + post analytics through Meta's Graph API.
// Per profile (id upper-cased, "-" → "_"), set these env vars on the server:
//   IG_TOKEN_<ID>, IG_USER_ID_<ID>        Instagram Business/Creator account (long-lived token)
//   FB_TOKEN_<ID>, FB_PAGE_ID_<ID>        Facebook Page (page access token)
// TikTok / Pinterest are fed through /api/ingest (vidIQ connector or any scraper).
const GRAPH = 'https://graph.facebook.com/v21.0'
const today = () => new Date().toISOString().slice(0, 10)

export function configFor(profile: string) {
  const k = envKey(profile)
  return {
    instagram: !!(process.env[`IG_TOKEN_${k}`] && process.env[`IG_USER_ID_${k}`]) || !!process.env.WINDSOR_API_KEY,
    windsor: !!process.env.WINDSOR_API_KEY,
    facebook: !!(process.env[`FB_TOKEN_${k}`] && process.env[`FB_PAGE_ID_${k}`]),
    tiktok: false, pinterest: false,
  }
}

async function g<T = any>(path: string, token: string, params: Record<string, string> = {}): Promise<T> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const qs = new URLSearchParams({ ...params, access_token: token })
  const res = await fetch(`${GRAPH}/${path}?${qs}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  const j = await res.json()
  if (j.error) throw new Error(j.error.message || 'Graph error')
  return j
}

async function totalValue(id: string, token: string, metric: string, since: number, until: number): Promise<number | undefined> {
  try {
    const j = await g(`${id}/insights`, token, { metric, period: 'day', metric_type: 'total_value', since: String(since), until: String(until) })
    return j.data?.[0]?.total_value?.value
  } catch { return undefined }
}

export async function syncInstagram(profile: string, creds?: { token: string; uid: string }): Promise<Partial<FeedData> & { errors: string[] }> {
  const k = envKey(profile)
  const token = creds?.token ?? process.env[`IG_TOKEN_${k}`]!, uid = creds?.uid ?? process.env[`IG_USER_ID_${k}`]!
  const errors: string[] = []
  const now = Math.floor(Date.now() / 1000), day = 86400
  const snap: MetricSnapshot = { id: `ig-${today()}`, platform: 'instagram', date: today(), source: 'graph-api' }

  try {
    const p = await g(uid, token, { fields: 'followers_count,follows_count,media_count' })
    snap.followers = p.followers_count; snap.following = p.follows_count; snap.posts = p.media_count
  } catch (e) { errors.push(`profile: ${(e as Error).message}`) }

  // Last 7 days of account insights (each metric on its own so one failure never blanks the rest).
  const since = now - 7 * day
  const keys: [keyof MetricSnapshot, string][] = [
    ['reach', 'reach'], ['views', 'views'], ['profileVisits', 'profile_views'], ['accountsEngaged', 'accounts_engaged'],
    ['interactions', 'total_interactions'], ['likes', 'likes'], ['comments', 'comments'], ['shares', 'shares'],
    ['saves', 'saves'], ['websiteClicks', 'website_clicks'],
  ]
  await Promise.all(keys.map(async ([field, metric]) => {
    const v = await totalValue(uid, token, metric, since, now)
    if (v !== undefined) (snap as unknown as Record<string, unknown>)[field] = v
  }))
  try {
    const j = await g(`${uid}/insights`, token, { metric: 'follower_count', period: 'day', since: String(since), until: String(now) })
    const vals: { value: number }[] = j.data?.[0]?.values ?? []
    snap.newFollowers = vals.reduce((a, b) => a + (b.value || 0), 0)
  } catch { /* optional */ }

  const posts: PostRecord[] = []
  try {
    const m = await g(`${uid}/media`, token, { fields: 'id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count', limit: '20' })
    for (const x of (m.data ?? []).slice(0, 20)) {
      const reel = x.media_product_type === 'REELS'
      const rec: PostRecord = {
        id: x.id, platform: 'instagram', url: x.permalink, caption: x.caption ?? '',
        type: reel ? 'reel' : x.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : x.media_type === 'VIDEO' ? 'video' : 'image',
        postedAt: x.timestamp, thumbnail: x.thumbnail_url || x.media_url, likes: x.like_count, comments: x.comments_count, source: 'graph-api',
      }
      const sets = reel ? ['reach,saved,shares,views,ig_reels_avg_watch_time', 'reach,saved,shares'] : ['reach,saved,shares,views', 'reach,saved']
      for (const metric of sets) {
        try {
          const ins = await g(`${x.id}/insights`, token, { metric })
          for (const d of ins.data ?? []) {
            const v = d.values?.[0]?.value
            if (d.name === 'reach') rec.reach = v
            if (d.name === 'saved') rec.saves = v
            if (d.name === 'shares') rec.shares = v
            if (d.name === 'views') rec.views = v
            if (d.name === 'ig_reels_avg_watch_time') rec.avgWatchSec = v / 1000
          }
          break
        } catch { /* try next metric set */ }
      }
      posts.push(rec)
    }
  } catch (e) { errors.push(`media: ${(e as Error).message}`) }

  return { metrics: [snap], posts, errors }
}

export async function syncFacebook(profile: string): Promise<Partial<FeedData> & { errors: string[] }> {
  const k = envKey(profile)
  const token = process.env[`FB_TOKEN_${k}`]!, pid = process.env[`FB_PAGE_ID_${k}`]!
  const errors: string[] = []
  const snap: MetricSnapshot = { id: `fb-${today()}`, platform: 'facebook', date: today(), source: 'graph-api' }
  try {
    const p = await g(pid, token, { fields: 'followers_count,fan_count' })
    snap.followers = p.followers_count ?? p.fan_count
  } catch (e) { errors.push(`page: ${(e as Error).message}`) }
  const posts: PostRecord[] = []
  try {
    const f = await g(`${pid}/posts`, token, { fields: 'id,message,permalink_url,created_time,full_picture,shares,reactions.summary(true),comments.summary(true)', limit: '15' })
    for (const x of f.data ?? []) posts.push({
      id: x.id, platform: 'facebook', url: x.permalink_url, caption: x.message ?? '', type: 'post', postedAt: x.created_time,
      thumbnail: x.full_picture, likes: x.reactions?.summary?.total_count, comments: x.comments?.summary?.total_count, shares: x.shares?.count, source: 'graph-api',
    })
  } catch (e) { errors.push(`posts: ${(e as Error).message}`) }
  return { metrics: [snap], posts, errors }
}

export async function syncProfile(profile: string) {
  const cfg = configFor(profile)
  const results: Record<string, { ok: boolean; errors: string[] }> = {}
  const merged: FeedData = { metrics: [], posts: [], research: [] }
  const k = envKey(profile)
  const stored = await getIgConn(profile)
  const hasGraph = !!stored || !!(process.env[`IG_TOKEN_${k}`] && process.env[`IG_USER_ID_${k}`])
  const run = (name: 'instagram' | 'facebook') => name === 'facebook' ? syncFacebook(profile)
    : stored ? syncInstagram(profile, stored) : hasGraph ? syncInstagram(profile) : syncWindsor(profile)
  for (const name of ['instagram', 'facebook'] as const) {
    if (name === 'instagram' ? !(cfg.instagram || stored) : !cfg[name]) continue
    try {
      const r = await run(name)
      merged.metrics.push(...(r.metrics ?? [])); merged.posts.push(...(r.posts ?? []))
      results[name] = { ok: true, errors: r.errors }
    } catch (e) { results[name] = { ok: false, errors: [(e as Error).message] } }
  }
  if (merged.metrics.length || merged.posts.length) await mergeFeed(profile, merged)
  return { configured: cfg, results }
}
