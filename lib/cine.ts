import { useDesign } from './design'
// Cinematic photography: free-licence (CC0 / public domain) photos in /public/img, credited on the homepage.
// Every photo can be replaced from Admin → Design Studio; replacements live in the saved design.
const PROFILE_IMG: Record<string, string> = {
  'oyyenasir': 'p1', 'mic-culture': 'p2', 'nasir-directs': 'p3', 'inside-faasle': 'p4', 'nasirgpt': 'p5',
  'assignment-panel': 'p6', 'faasle': 'p7', 'faasle-tv': 'p8', 'shots-by-salik': 'p9',
}
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
export const img = (k: string) => useDesign.getState().design.images[k] ?? `/img/${k}.jpg`
export const profileImg = (id: string) => img(PROFILE_IMG[id] ?? 'p' + (1 + (hash(id) % 9)))

const ROUTES: [string, string][] = [
  ['/strategy', 'strategy'], ['/research', 'research'], ['/overview', 'overview'], ['/calendar', 'calendar'], ['/shooting', 'shooting'],
  ['/posting', 'posting'], ['/today', 'today'], ['/scripts', 'scripts'], ['/references', 'references'], ['/inspirations', 'inspirations'],
  ['/moodboard', 'moodboard'], ['/connections', 'connections'], ['/settings', 'settings'], ['/before-script', 'scripts'], ['/before-post', 'checks'],
  ['/after-post', 'strategy'], ['/categories', 'categories'], ['/planner', 'planner'], ['/admin', 'settings'], ['/account', 'overview'], ['/profiles', 'connections'],
]
export const routeImg = (path: string) => img((ROUTES.find(([r]) => path.startsWith(r)) ?? ['', 'strategy'])[1])
/** Every photo slot, for the Design Studio's image library. */
export const PHOTO_SLOTS: { key: string; label: string }[] = [
  ...Object.entries(PROFILE_IMG).map(([id, key]) => ({ key, label: `Profile · ${id}` })),
  ...['strategy', 'research', 'overview', 'calendar', 'shooting', 'posting', 'today', 'scripts', 'references', 'inspirations', 'moodboard', 'connections', 'settings', 'checks', 'planner', 'categories'].map(k => ({ key: k, label: `Page · ${k}` })),
]
