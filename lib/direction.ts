// Creative direction: ONE identity per profile, daily creative questions, and a check of where
// the answers are heading. Client-safe types and helpers (storage lives in directionStore.ts).

export interface Identity {
  statement: string   // the one-line direction of the profile
  pillars: string     // 3-5 recurring themes
  tone: string        // how it sounds
  look: string        // how it looks
  setAt: string
}
export interface DirectionQ { id: string; q: string }
export interface Analysis {
  forDate: string          // the day whose answers were reviewed
  at: string
  summary: string          // where the profile is heading, in plain words
  deviates: boolean        // do today's answers drift from the current identity?
  proposed?: Identity      // the new identity the answers point to (only when deviates)
  decision: 'pending' | 'kept' | 'changed' | 'none'
}
export interface Direction {
  identity: Identity | null
  today: { date: string; questions: DirectionQ[]; answers: Record<string, string>; answeredAt?: string } | null
  analysis: Analysis | null
  history: { date: string; identity: Identity; note?: string }[]
  updatedAt?: string
}
export const EMPTY_DIRECTION: Direction = { identity: null, today: null, analysis: null, history: [] }

// Used until the daily task writes tailored questions. Three per day, rotating.
const POOL: string[] = [
  'If this profile walked into a room, how would it enter and what would people remember an hour later?',
  'What is the one feeling a viewer should have after every post, and what in the post creates it?',
  'Which three words would you be upset to see used about this profile, and which three would make you proud?',
  'What do you keep making that you secretly wish you could stop, and what would you make instead?',
  'Name one creator or brand you admire. What exactly do you take from them, and what do you refuse to copy?',
  'What is the story only you can tell on this profile, and why has nobody else told it?',
  'Describe the look of the profile as a place: light, colours, sounds, time of day.',
  'What would you stop posting for the next 30 days to make the rest stronger?',
  'Who is the one person this profile is really for? What is on their mind at 11pm?',
  'What opinion do you hold about this field that most people in it would disagree with?',
  'Which post so far felt most like the real you or the real brand? What made it feel true?',
  'If the profile had a rule it never breaks, what is it? And a rule you are ready to break?',
  'Where do you want this profile to be in a year, and what is the smallest change this week that moves it there?',
  'What did you do this week that surprised you creatively? Should the profile lean into it or leave it?',
]
export function fallbackQuestions(date: string, n = 3): DirectionQ[] {
  const seed = Math.floor(Date.parse(date + 'T00:00:00Z') / 86_400_000)
  return Array.from({ length: n }, (_, i) => { const k = (seed * n + i) % POOL.length; return { id: `q${k}`, q: POOL[k] } })
}

export const cleanText = (s: unknown, max = 1200) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max)
export function cleanIdentity(x: unknown, now = new Date().toISOString()): Identity | null {
  const o = (x ?? {}) as Record<string, unknown>
  const statement = cleanText(o.statement, 300)
  if (!statement) return null
  return { statement, pillars: cleanText(o.pillars, 400), tone: cleanText(o.tone, 400), look: cleanText(o.look, 400), setAt: now }
}
