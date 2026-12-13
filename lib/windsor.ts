import type { MetricSnapshot, PostRecord, FeedData } from './types'
import { resolveProfile } from './profileServer'
import { PROFILES, reservedHandles } from './profiles'
import { readHandle } from './handleStore'

// Pulls Instagram analytics through Windsor.ai, so the portal needs no Meta app review and no AI subscription.
// One server env var: WINDSOR_API_KEY (Windsor.ai → API key). Each Instagram account connected in Windsor is
// matched to a profile by its @handle (the handle set for the profile in lib/profiles.ts / Connections).
const BASE = 'https://connectors.windsor.ai/instagram'

type Row = Record<string, string | number | null>

async function pull(fields: string[], preset: string): Promise<Row[]> {
  const qs = new URLSearchParams({ api_key: process.env.WINDSOR_API_KEY!, date_preset: preset, fields: fields.join(',') })
  const res = await fetch(`${BASE}?${qs}`, { cache: 'no-store', signal: AbortSignal.timeout(45000) })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j?.message || j?.error || `Windsor error ${res.status}`)
  return (Array.isArray(j) ? j : j.data ?? []) as Row[]
}

const n = (v: unknown) => (typeof v === 'number' ? v : undefined)
const TYPE: Record<string, string> = { REELS: 'reel', REEL: 'reel', CAROUSEL_ALBUM: 'carousel', VIDEO: 'video', IMAGE: 'image' }

export async function syncWindsor(profile: string): Promise<Partial<FeedData> & { errors: string[] }> {
  const def = await resolveProfile(profile)
  const handle = ((def?.handle || (await readHandle(profile).catch(() => null))?.handle) ?? '').replace(/^@/, '').toLowerCase()
  // Windsor holds the owner's connected accounts: a member-created profile may never pull one of the built-in handles.
  if (def && !PROFILES.some(p => p.id === def.id) && reservedHandles().includes(handle)) {
    return { metrics: [], posts: [], errors: ['this handle is reserved'] }
  }
  const errors: string[] = []
  if (!handle) return { metrics: [], posts: [], errors: ['no Instagram handle set for this profile'] }
  const mine = (r: Row) => String(r.username ?? '').toLowerCase() === handle

  const byDate = new Map<string, MetricSnapshot>()
  try {
    const rows = (await pull(['date', 'username', 'followers_count', 'follows_count', 'media_count', 'reach', 'views', 'accounts_engaged',
      'total_interactions', 'likes', 'comments', 'shares', 'saves', 'follower_count_1d'], 'last_30d')).filter(mine)
    for (const r of rows) {
      const date = String(r.date).slice(0, 10)
      const s = byDate.get(date) ?? { id: `ig-${date}`, platform: 'instagram' as const, date, source: 'windsor' }
      Object.assign(s, Object.fromEntries(Object.entries({
        followers: n(r.followers_count), following: n(r.follows_count), posts: n(r.media_count), reach: n(r.reach), views: n(r.views),
        accountsEngaged: n(r.accounts_engaged), interactions: n(r.total_interactions), likes: n(r.likes), comments: n(r.comments),
        shares: n(r.shares), saves: n(r.saves), newFollowers: n(r.follower_count_1d),
      }).filter(([, v]) => v !== undefined)))
      byDate.set(date, s)
    }
  } catch (e) { errors.push(`account: ${(e as Error).message}`) }

  const posts: PostRecord[] = []
  try {
    const rows = (await pull(['username', 'media_id', 'media_caption', 'media_permalink', 'media_type', 'media_product_type', 'timestamp',
      'media_thumbnail_url', 'media_like_count', 'media_comments_count', 'media_reach', 'media_views', 'media_saved', 'media_shares',
      'media_reel_avg_watch_time'], 'last_90d')).filter(mine)
    for (const r of rows) {
      if (!r.media_id) continue
      const t = String(r.media_product_type || r.media_type || '').toUpperCase()
      posts.push({
        id: String(r.media_id), platform: 'instagram', url: String(r.media_permalink ?? ''), caption: String(r.media_caption ?? ''),
        type: TYPE[t] ?? 'image', postedAt: String(r.timestamp ?? '').replace('+0000', 'Z'), thumbnail: r.media_thumbnail_url ? String(r.media_thumbnail_url) : undefined,
        likes: n(r.media_like_count), comments: n(r.media_comments_count), reach: n(r.media_reach), views: n(r.media_views),
        saves: n(r.media_saved), shares: n(r.media_shares), avgWatchSec: n(r.media_reel_avg_watch_time) !== undefined ? (r.media_reel_avg_watch_time as number) / 1000 : undefined,
        source: 'windsor',
      })
    }
  } catch (e) { errors.push(`media: ${(e as Error).message}`) }

  return { metrics: Array.from(byDate.values()), posts, errors }
}
