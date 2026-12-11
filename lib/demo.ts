import type { FeedData, MetricSnapshot, PostRecord, ResearchItem, DayCell } from './types'
import { addDays, todayKey } from './dates'

// Sample data for the guest demo. Deterministic, entirely fictional.
function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 } }

export function demoFeed(): FeedData {
  const r = rng(42)
  const today = todayKey()
  const metrics: MetricSnapshot[] = []
  let ig = 11840, tt = 4210
  for (let i = 90; i >= 0; i--) {
    const date = addDays(today, -i)
    const dIg = Math.round(8 + r() * 26 + (i % 9 === 0 ? 40 : 0))
    const dTt = Math.round(2 + r() * 14)
    ig += dIg; tt += dTt
    // Snapshots are rolling 28-day totals, like the real Instagram insights.
    metrics.push({ id: `ig-${date}`, platform: 'instagram', date, followers: ig, newFollowers: dIg + 6, unfollows: 6, reach: Math.round(74000 + r() * 26000), views: Math.round(120000 + r() * 60000),
      profileVisits: Math.round(8200 + r() * 3200), accountsEngaged: Math.round(5200 + r() * 2200), interactions: Math.round(6200 + r() * 2200),
      likes: Math.round(4600 + r() * 1500), comments: Math.round(260 + r() * 140), shares: Math.round(620 + r() * 400), saves: Math.round(980 + r() * 520), websiteClicks: Math.round(120 + r() * 90), source: 'demo' })
    metrics.push({ id: `tt-${date}`, platform: 'tiktok', date, followers: tt, newFollowers: dTt, reach: Math.round(31000 + r() * 14000), views: Math.round(52000 + r() * 30000),
      interactions: Math.round(2600 + r() * 1400), likes: Math.round(1800 + r() * 700), comments: Math.round(120 + r() * 80), shares: Math.round(200 + r() * 160), saves: Math.round(160 + r() * 120), source: 'demo' })
  }
  const types = ['reel', 'reel', 'carousel', 'reel', 'image', 'reel', 'carousel']
  const caps = ['Three habits that changed my editing', 'What nobody tells you about your first 1k', 'Day in the studio — slow morning', 'The hook formula I use every week', 'Behind the scenes: the shoot that went wrong',
    'Save this for your next script', 'Why your reel dies at 3 seconds', 'My exact posting rhythm', 'Reading list for storytellers', 'A small thing that doubled my saves']
  const posts: PostRecord[] = Array.from({ length: 26 }, (_, i) => {
    const type = types[i % types.length]
    const views = Math.round((type === 'reel' ? 14000 : 6000) * (0.3 + r() * 2.2))
    return { id: `demo-post-${i}`, platform: 'instagram', url: '', caption: caps[i % caps.length], type, postedAt: `${addDays(today, -(i * 3 + 1))}T10:00:00.000Z`,
      views, reach: Math.round(views * (0.7 + r() * 0.2)), likes: Math.round(views * (0.03 + r() * 0.05)), comments: Math.round(views * 0.004 * (0.5 + r())),
      shares: Math.round(views * 0.008 * (0.4 + r() * 2)), saves: Math.round(views * 0.012 * (0.4 + r() * 2.5)), avgWatchSec: type === 'reel' ? Math.round(6 + r() * 10) : undefined, durationSec: type === 'reel' ? 28 : undefined, source: 'demo' }
  })
  const d = today
  const research: ResearchItem[] = [
    { id: 'dr1', date: d, type: 'hook', title: '“I deleted my best-performing reel. Here’s why.”', body: 'Pattern interrupt + confession. Works because it promises a reversal in the first 2 seconds. Pair with a before/after of your analytics.', sourceHandle: 'sample_creator', stats: '1.2M views · 5.8% saves', platform: 'instagram' },
    { id: 'dr2', date: d, type: 'topic', title: 'The “boring” part of your process, filmed beautifully', body: 'Series idea: one unglamorous step per episode (naming files, re-editing intros). Low effort, high relatability, easy to batch on one shoot day.', platform: 'instagram' },
    { id: 'dr3', date: d, type: 'script', title: 'Script breakdown — 24s “mistake I made” reel', body: 'HOOK (0–2s): bold claim on screen. SETUP (2–8s): one-line backstory. TURN (8–16s): the mistake, shown not told. PAYOFF (16–22s): the fix. CTA (22–24s): “save for later”.', sourceHandle: 'sample_creator', stats: '640k views', platform: 'instagram' },
    { id: 'dr4', date: d, type: 'arc', title: 'Three-act micro-story for a 30s reel', body: 'Want → obstacle → small win. Keep the obstacle visual (hands, tools, screens) and end on the result, not the lesson.' },
    { id: 'dr5', date: d, type: 'viral', title: 'Why this reel travelled: reply-to-comment format', body: 'It answers a real comment on camera, so the hook is borrowed social proof. Shares came from the “send to someone who…” caption line.', sourceHandle: 'another_sample', stats: '2.1M views · 11% shares', platform: 'instagram' },
    { id: 'dr6', date: addDays(d, -1), type: 'hook', title: '“Stop planning your content on Sundays.”', body: 'Contrarian opener. Follow with the exact replacement routine in three beats.', platform: 'instagram' },
    { id: 'dr7', date: addDays(d, -1), type: 'topic', title: 'Moodboard to final frame — the 3 references that shaped one shot', body: 'Show the references first, then the shot, then the difference. Strong for saves.', platform: 'instagram' },
    { id: 'dr8', date: addDays(d, -2), type: 'viral', title: 'Slow-zoom carousel with a one-word cover', body: 'Single bold word on slide one lifted swipe-through. Test with your own category words.', stats: '310k reach', platform: 'instagram' },
  ]
  return { metrics, posts, research, updatedAt: new Date().toISOString() }
}

export function demoDays(): DayCell[] {
  const t = todayKey()
  const mk = (off: number, goal: string, tasks: [string, boolean][]): DayCell => ({ date: addDays(t, off), goal, tasks: tasks.map(([text, done], i) => ({ id: `dd-${off}-${i}`, text, done })) })
  return [
    mk(0, 'Finish and schedule the week’s two reels', [['Write hook options for Thursday', true], ['Shoot B-roll for the studio series', false], ['Reply to top 10 comments', false]]),
    mk(1, 'Batch-edit', [['Cut reel #1', false], ['Captions + cover frames', false]]),
    mk(3, 'Post Thursday reel', [['Final check before posting', false], ['Post at 6pm', false]]),
    mk(-1, 'Planning day', [['Review last week’s analytics', true], ['Pick next series topic', true]]),
  ]
}
