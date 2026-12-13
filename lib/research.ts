import { createHash } from 'crypto'
import type { ResearchItem } from './types'
import type { ProfileDef } from './profiles'
import { ai, jsonOf } from './ai'
import type { ProfileContext } from './profileContext'

// Free research engine. Uses only open sources, nothing scraped from Instagram/TikTok:
//   Google Trends daily RSS (what is trending in a region), Google News RSS (per topic),
//   YouTube Data API (optional free key: top recent videos per topic, public stats),
//   Any free AI provider (optional, see lib/ai.ts) to turn signals into hooks and script ideas; without one, built-in templates are used.
// Every source fails soft: a missing key or a blocked request just means fewer items.

const day = () => new Date().toISOString().slice(0, 10)
const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 10)
const decode = (s: string) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim()
const tag = (xml: string, t: string) => decode((xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) ?? [])[1] ?? '')
const items = (xml: string) => xml.split(/<item>/).slice(1).map(x => x.split('</item>')[0])

async function get(url: string, ms = 12000) {
  const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (compatible; ContentOS/1.0)' } })
  if (!r.ok) throw new Error(`${r.status}`)
  return r
}

export const regionOf = (r?: string) => (r && /^[A-Za-z]{2}$/.test(r) ? r.toUpperCase() : (process.env.DEFAULT_REGION || 'PK').toUpperCase())

export async function regionTrends(region: string): Promise<ResearchItem[]> {
  try {
    const xml = await (await get(`https://trends.google.com/trending/rss?geo=${region}`)).text()
    return items(xml).slice(0, 8).map(it => {
      const title = tag(it, 'title'), traffic = tag(it, 'ht:approx_traffic')
      const news = tag(it, 'ht:news_item_title'), url = tag(it, 'ht:news_item_url') || tag(it, 'link')
      return {
        id: `trend-${region}-${day()}-${hash(title)}`, date: day(), type: 'topic' as const,
        title: `Trending in ${region}: ${title}`, body: news ? `Why it is up: ${news}` : 'Rising search interest today.',
        sourceUrl: url || undefined, stats: traffic ? `${traffic} searches` : undefined, platform: 'instagram' as const,
      }
    }).filter(i => i.title.length > 14)
  } catch { return [] }
}

export async function topicNews(seed: string, region: string, category?: string): Promise<ResearchItem[]> {
  try {
    const q = encodeURIComponent(`${seed} when:7d`)
    const xml = await (await get(`https://news.google.com/rss/search?q=${q}&hl=en&gl=${region}&ceid=${region}:en`)).text()
    return items(xml).slice(0, 3).map(it => {
      const title = tag(it, 'title'), src = tag(it, 'source')
      return {
        id: `news-${day()}-${hash(seed + title)}`, date: day(), type: 'topic' as const,
        title: title.replace(/ - [^-]+$/, ''), body: `Fresh angle on “${seed}”${src ? ` via ${src}` : ''}. Turn it into a take, reaction or explainer.`,
        sourceUrl: tag(it, 'link') || undefined, platform: 'instagram' as const, category,
      }
    })
  } catch { return [] }
}

interface YtVideo { id: string; snippet: { title: string; channelTitle: string; publishedAt: string }; statistics?: { viewCount?: string; likeCount?: string } }
export async function topVideos(seed: string, region: string, category?: string): Promise<ResearchItem[]> {
  const key = process.env.YOUTUBE_API_KEY
  if (!key) return []
  try {
    const since = new Date(Date.now() - 14 * 864e5).toISOString()
    const s = await (await get(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&order=viewCount&maxResults=6&regionCode=${region}&publishedAfter=${since}&q=${encodeURIComponent(seed)}&key=${key}`)).json()
    const ids = (s.items ?? []).map((x: { id: { videoId: string } }) => x.id.videoId).join(',')
    if (!ids) return []
    const v = await (await get(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids}&key=${key}`)).json()
    return (v.items as YtVideo[] ?? []).slice(0, 4).map(x => ({
      id: `yt-${x.id}`, date: day(), type: 'viral' as const, title: x.snippet.title,
      body: `Top short for “${seed}” in the last 14 days from ${x.snippet.channelTitle}. Download it, then drop it in Video lab for a full breakdown.`,
      videoUrl: `https://www.youtube.com/watch?v=${x.id}`, sourceHandle: x.snippet.channelTitle,
      stats: x.statistics?.viewCount ? `${Number(x.statistics.viewCount).toLocaleString()} views` : undefined, platform: 'instagram' as const, category,
    }))
  } catch { return [] }
}

async function ideas(p: ProfileDef, signals: ResearchItem[], region: string, ctx?: ProfileContext): Promise<ResearchItem[]> {
  if (!signals.length) return []
  const sig = signals.slice(0, 14).map((s, i) => `${i + 1}. ${s.title}${s.stats ? ` (${s.stats})` : ''}`).join('\n')
  const out = await ai(
    `You are a short-form content strategist for "${p.name}" (${p.tagline}). ${ctxLine(p, ctx)} Audience region: ${region}.\n` +
    `Today's real signals:\n${sig}\n\nReturn JSON {"ideas":[objects {"type":"hook"|"topic"|"script","category":string,"title":string,"body":string}]} with ${Math.max(6, (ctx?.categories.length ?? 0) * 2)} ideas, spread so EVERY category gets at least 2 ideas (use the exact category name; if there are no categories use "General" and follow the identity). ` +
    `Hooks are one opening line (max 14 words). Topics are a content angle with why it fits this profile. Scripts are a 4 to 6 beat outline. Only use the signals above as inspiration, never invent statistics.`,
    { json: true })
  type Raw = { type: string; category?: string; title: string; body: string }
  const parsed = jsonOf(out) as { ideas?: Raw[] } | Raw[] | null
  const arr = Array.isArray(parsed) ? parsed : parsed?.ideas
  if (!arr) return templateIdeas(p, signals, ctx)
  const names = (ctx?.categories ?? []).map(c => c.name)
  const fix = (c?: string) => names.find(n => n.toLowerCase() === String(c ?? '').toLowerCase()) ?? (names.length ? undefined : 'General')
  return arr.filter(a => a.title && ['hook', 'topic', 'script'].includes(a.type)).slice(0, 40).map(a => ({
    id: `idea-${day()}-${hash(p.id + a.title)}`, date: day(), type: a.type as ResearchItem['type'],
    title: a.title.slice(0, 140), body: (a.body ?? '').slice(0, 900), platform: 'instagram' as const, category: fix(a.category) ?? names[0],
  }))
}

// No AI key: proven hook formulas filled with today's real signals. Starters to rewrite in your own voice.
const HOOKS = [
  (t: string) => `Everyone is talking about ${t}. Here is the part nobody mentions.`,
  (t: string) => `I ignored ${t} for a week. Here is what changed my mind.`,
  (t: string) => `3 things ${t} teaches you about your own content.`,
  (t: string) => `Stop scrolling: what ${t} means for your next post.`,
]
function templateIdeas(p: ProfileDef, signals: ResearchItem[], ctx?: ProfileContext): ResearchItem[] {
  const cats = ctx?.categories.length ? ctx.categories.map(c => c.name) : p.categories
  const topics = signals.filter(s => s.type === 'topic').slice(0, Math.max(4, cats.length))
  return topics.map((s, i) => {
    const t = s.title.replace(/^Trending in \w+: /, '').slice(0, 60)
    const cat = cats[i % cats.length]
    return {
      id: `tpl-${day()}-${hash(p.id + t)}`, date: day(), type: 'hook' as const, title: HOOKS[i % HOOKS.length](t),
      body: `Template starter for your “${cat}” category, built on a real signal from today. Rewrite it in your own voice before using.`,
      sourceUrl: s.sourceUrl, platform: 'instagram' as const, category: ctx?.categories.length ? cat : 'General',
    }
  })
}

function ctxLine(p: ProfileDef, ctx?: ProfileContext) {
  const cats = ctx?.categories.length ? `Content categories (every one must get ideas): ${ctx.categories.map(c => `${c.name}${c.description ? ` (${c.description})` : ''}`).join('; ')}.` : `No categories are set: follow the overall identity.`
  const id = ctx?.identity ? ` Creative identity: ${ctx.identity.statement}. Pillars: ${ctx.identity.pillars}. Tone: ${ctx.identity.tone}. Look: ${ctx.identity.look}.` : ''
  const vis = ctx?.visual ? ` Visual identity: palette ${ctx.visual.palette.join(', ')}; type ${ctx.visual.font}.` : ''
  return cats + id + vis
}

export async function runResearch(p: ProfileDef, regionIn?: string, ctx?: ProfileContext): Promise<{ items: ResearchItem[]; sources: Record<string, number> }> {
  const region = regionOf(regionIn)
  // Seeds follow the profile's categories (and its field); with no categories they follow the profile's own seeds and identity.
  const cats = ctx?.categories.length ? ctx.categories.slice(0, 8) : []
  const seeds: { q: string; cat?: string }[] = cats.length
    ? cats.map(c => ({ q: `${c.name} ${p.tagline.split(/[,&·]/)[0]}`.slice(0, 90), cat: c.name }))
    : [...(ctx?.identity ? [{ q: ctx.identity.statement.slice(0, 90), cat: 'General' }] : []), ...p.research.slice(0, 3).map(q => ({ q, cat: 'General' as string | undefined }))].slice(0, 4)
  const [trend, ...rest] = await Promise.all([regionTrends(region), ...seeds.flatMap(s => [topicNews(s.q, region, s.cat), topVideos(s.q, region, s.cat)])])
  const news = rest.filter((_, i) => i % 2 === 0).flat(), vids = rest.filter((_, i) => i % 2 === 1).flat()
  const base = [...vids, ...news, ...trend.map(t => ({ ...t, category: 'General' }))]
  const gen = await ideas(p, base, region, ctx)
  return { items: [...gen, ...base], sources: { trends: trend.length, news: news.length, videos: vids.length, ideas: gen.length } }
}
