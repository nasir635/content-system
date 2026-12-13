import type { ResearchItem } from './types'

/** Views parsed from a stats line such as "2.6M views, 457x median" or "1.2B views"; 0 when none. */
export function statViews(stats?: string): number {
  const m = /(\d[\d,.]*)\s*(billion|million|thousand|b|m|k)\b/i.exec(stats ?? '')
  if (!m) return 0
  const n = parseFloat(m[1].replace(/,/g, ''))
  if (!Number.isFinite(n)) return 0
  const u = m[2].toLowerCase()
  return Math.round(n * (u.startsWith('b') ? 1e9 : u.startsWith('m') ? 1e6 : 1e3))
}

export const VIRAL_VIEWS = 1_000_000
/** A concrete outlier that reached a million or more views: always kept, shown as saved. */
export const isMillionViral = (r: Pick<ResearchItem, 'type' | 'stats'>) => r.type === 'viral' && statViews(r.stats) >= VIRAL_VIEWS
