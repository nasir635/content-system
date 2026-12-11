import type { Category, Connection, ShootItem, TemplateSlot } from './types'

// One umbrella, nine fully separate profile workspaces. Each profile owns its own
// data blob (cloud + local) — nothing is shared between them.
export interface Palette {
  primary: string   // UI action colour (buttons / active states) — always readable on white
  dominant: string  // brand-defining colour (60%)
  light: string     // light neutral (30%)
  dark: string      // dark neutral (30%)
  accent1: string   // accent (10%)
  accent2: string   // accent (10%)
  names: [string, string, string, string, string]
}

export interface ProfileDef {
  id: string
  name: string
  handle: string        // main Instagram handle (editable per profile in Connections)
  tagline: string
  font: string          // display typeface that gives the profile its character
  palette: Palette
  categories: string[]
  connections: Connection[]
  questions: { id: string; q: string; hint: string }[]   // shooting-requirement cards
  shoots?: Omit<ShootItem, 'id' | 'createdAt'>[]
  template?: Omit<TemplateSlot, 'id'>[]
  research: string[]    // search seeds used by the daily research task
}

const ig = (handle: string): Connection => ({ platform: 'instagram', handle, url: handle ? `https://instagram.com/${handle}` : '' })
const blank = (platform: Connection['platform']): Connection => ({ platform, handle: '', url: '' })
const conns = (h: string): Connection[] => [ig(h), blank('tiktok'), blank('pinterest'), blank('facebook')]

const COMMON_Q = [
  { id: 'formats',   q: 'What formats does this profile need shot regularly?', hint: 'Reels, carousels, talking head, vlog, podcast, B-roll, stills…' },
  { id: 'locations', q: 'Where can you shoot — and at what time of day?',       hint: 'Roof at 4pm, studio, café, outdoors, client site…' },
  { id: 'people',    q: 'Who / what appears on camera?',                        hint: 'You, a co-host, a model, products, a team…' },
  { id: 'gear',      q: 'What gear, props or prints must be ready beforehand?',  hint: 'Lights, mic, tripod, printed cards, garments, set pieces…' },
  { id: 'cadence',   q: 'How many shoot days per week, and how many pieces per day?', hint: 'e.g. 2 days × 3 episodes' },
  { id: 'after',     q: 'How should footage be sorted after a shoot?',          hint: 'Folder structure, naming, what gets backed up' },
]

export const PROFILES: ProfileDef[] = [
  {
    id: 'oyyenasir', name: 'oyyenasir', handle: 'oyyenasir',
    tagline: 'Personal storytelling, nostalgia & life',
    font: "'Playfair Display', Georgia, serif",
    palette: { primary: '#D95D24', dominant: '#D95D24', light: '#F5EFE6', dark: '#1C1B19', accent1: '#5C6650', accent2: '#C9B79C',
      names: ['Burnt Film Orange', 'Warm Cream', 'Deep Charcoal', 'Faded Olive', 'Dusty Sand'] },
    categories: ['Kissa e Nazr', 'Rozmarah by Design', 'Creativity (Rick Rubin)', 'Vlog', 'Faasle Journey', 'How-to', 'Aesthetic'],
    connections: conns('oyyenasir'),
    questions: COMMON_Q,
    shoots: [
      { title: 'Shoot with Shanza', details: 'Pre-episode series episode + a new-series episode + a proper vlog. Record POVs of both of us, plus stills for carousels.', location: 'Outside / roof (~4pm)', weekday: 1, prep: 'Prepare script + shot list for the new series; script + filler shots for the pre-episode series; home-series episodes in case a good spot appears.', afterShoot: 'Sort into folders: vlog · home series · carousels · music reel · Faasle & how-to.', status: 'todo' },
      { title: 'Home series — 2 episodes (roof + room)', details: 'Kissa e Nazr / Rozmarah by Design. Max 2–3 episodes per roof session.', location: 'Roof (4pm) + room', weekday: 2, prep: 'Scripts must be fully ready the night before. Write scripts, analyse existing data, fill gaps, note what to improve.', afterShoot: 'Log which rep number each episode is (Rep x of 10).', status: 'todo' },
      { title: 'Shoot with Shanza (mid-week)', details: 'Same block as Monday: pre-episode, new series, vlog, home-series attempt, carousel shots, POVs.', location: 'Outside', weekday: 3, prep: 'Prep scripts and shots again — vlog needs its blueprint/checklist open while shooting.', afterShoot: 'Sort footage into the five folders.', status: 'todo' },
      { title: 'Faasle content + café', details: 'Faasle episodes (make clear: what this episode is, what stage, why it matters) and café content.', location: 'Studio / café', weekday: 4, prep: 'Pick scripts first; make sure anything to be shown is already printed.', afterShoot: 'Tag footage by Faasle stage.', status: 'todo' },
      { title: 'Mic Culture — podcast style', details: 'Podcast-style conversation shoot.', location: 'Podcast set', weekday: 5, prep: 'Guest/topic locked, questions written, audio checked.', afterShoot: 'Back up audio + video separately.', status: 'todo' },
      { title: 'Shoot with Shanza (weekend)', details: 'Pre-episode, new series, vlog, home-series attempt, carousel shots, POVs.', location: 'Outside', weekday: 6, prep: 'Same prep as Monday.', afterShoot: 'Sort into folders.', status: 'todo' },
    ],
    template: [
      { weekday: 1, platform: 'instagram', format: 'reel', title: 'Kissa e Nazr episode', time: '18:00' },
      { weekday: 1, platform: 'instagram', format: 'carousel', title: 'Kissa e Nazr carousel (2h after reel)', time: '20:00' },
      { weekday: 2, platform: 'instagram', format: 'reel', title: 'Rozmarah by Design reel', time: '18:00' },
      { weekday: 2, platform: 'instagram', format: 'carousel', title: 'Rozmarah carousel (2h after reel)', time: '20:00' },
      { weekday: 3, platform: 'instagram', format: 'reel', title: 'Aesthetic reel — music only', time: '18:00' },
      { weekday: 4, platform: 'instagram', format: 'reel', title: 'Faasle reel', time: '18:00' },
      { weekday: 4, platform: 'instagram', format: 'carousel', title: 'Faasle carousel (2h after reel)', time: '20:00' },
      { weekday: 5, platform: 'instagram', format: 'reel', title: 'Vlog — with Salik or Shanza', time: '18:00' },
      { weekday: 6, platform: 'instagram', format: 'reel', title: 'How to create content', time: '18:00' },
    ],
    research: ['pakistani nostalgia reels', 'south asian culture storytelling', 'creativity rick rubin', 'filmmaking how to', 'desi lifestyle vlog'],
  },
  {
    id: 'mic-culture', name: 'Mic Culture', handle: '',
    tagline: 'Audio, podcasts, conversations & vocal storytelling',
    font: "'Oswald', 'Arial Narrow', sans-serif",
    palette: { primary: '#9E1B24', dominant: '#9E1B24', light: '#E5E5E5', dark: '#121212', accent1: '#E09F3E', accent2: '#3D2432',
      names: ['Studio Crimson', 'Warm Mic Silver', 'Acoustic Black', 'Warm Tungsten', 'Muted Plum'] },
    categories: ['Podcast clips', 'Guest highlights', 'Hot takes', 'Behind the mic'],
    connections: conns(''),
    questions: [...COMMON_Q, { id: 'guests', q: 'Who are the next guests / topics?', hint: 'Names, themes, confirmed dates' }],
    shoots: [{ title: 'Podcast-style shoot', details: 'Mic Culture conversation, podcast style.', location: 'Podcast set', weekday: 5, prep: 'Guest + questions locked. Mic, lights, 2 cameras checked.', afterShoot: 'Back up raw audio and video separately; mark clip-worthy moments.', status: 'todo' }],
    research: ['podcast clips viral', 'conversation reels hooks', 'urdu podcast', 'interview short form'],
  },
  {
    id: 'nasir-directs', name: 'Nasir Directs', handle: 'nasirdirects',
    tagline: 'South Asian art history, design archaeology & culture',
    font: "'Lora', Georgia, serif",
    palette: { primary: '#A62C23', dominant: '#A62C23', light: '#EAE0D0', dark: '#141413', accent1: '#1D426B', accent2: '#C59B49',
      names: ['Mughal Vermilion', 'Aged Manuscript', 'Soot Ink', 'Lapis Lazuli', 'Antique Brass'] },
    categories: ['Design archaeology', 'Art history', 'Craft & textiles', 'Architecture', 'Culture deep-dive'],
    connections: conns('nasirdirects'),
    questions: [...COMMON_Q, { id: 'archive', q: 'What archive visuals / artefacts do you need to source or shoot?', hint: 'Museum shots, manuscripts, textile close-ups, paper cut-outs' }],
    research: ['south asian art history', 'mughal design explained', 'jaali architecture', 'ajrak block printing', 'design archaeology reels'],
  },
  {
    id: 'inside-faasle', name: 'Inside Faasle', handle: 'insidefaasle',
    tagline: 'Founder journey, brand building & creative decisions',
    font: "'Roboto Mono', ui-monospace, monospace",
    palette: { primary: '#1F4E8C', dominant: '#1F4E8C', light: '#F4F4F0', dark: '#262729', accent1: '#DEC99B', accent2: '#E05A47',
      names: ['Blueprint Cobalt', 'Drafting Paper', 'Graphite', 'Masking Tape Buff', 'Marker Coral'] },
    categories: ['Founder journey', 'Sketches & tech packs', 'Behind the scenes', 'Lessons learned'],
    connections: conns('insidefaasle'),
    questions: [...COMMON_Q, { id: 'stage', q: 'Which stage of the brand journey is each episode about?', hint: 'Make clear: what the episode is, what stage, why it matters' }],
    shoots: [{ title: 'Faasle journey episodes', details: 'Episodes on the psychological journey of building the brand. Small pictures + printed material.', location: 'Studio / café', weekday: 4, prep: 'Pick scripts first, print anything to be shown.', afterShoot: 'Tag by stage.', status: 'todo' }],
    research: ['founder journey reels', 'clothing brand behind the scenes', 'fashion startup pakistan', 'brand building lessons'],
  },
  {
    id: 'nasirgpt', name: 'NasirGPT', handle: '',
    tagline: 'AI, tools & workflows for creators',
    font: "'JetBrains Mono', ui-monospace, monospace",
    palette: { primary: '#5B3FD6', dominant: '#5B3FD6', light: '#F6F5FB', dark: '#14131F', accent1: '#2DD4A0', accent2: '#F5B544',
      names: ['Neural Violet', 'Paper Lilac', 'Terminal Ink', 'Signal Mint', 'Prompt Amber'] },
    categories: ['AI tools', 'Workflows', 'Prompts', 'Build in public'],
    connections: conns(''),
    questions: [...COMMON_Q, { id: 'screen', q: 'Which screen-recordings / demos are needed?', hint: 'Tools, prompts, before/after results' }],
    research: ['ai tools for creators', 'claude workflows', 'chatgpt prompts reels', 'ai productivity short form'],
  },
  {
    id: 'assignment-panel', name: 'Assignment Panel', handle: '',
    tagline: 'Education, academic systems & student platform',
    font: "'Work Sans', system-ui, sans-serif",
    palette: { primary: '#146C43', dominant: '#146C43', light: '#F8FAFC', dark: '#1E293B', accent1: '#F59E0B', accent2: '#D1FAE5',
      names: ['Academic Emerald', 'Crisp Chalk', 'Slate Navy', 'Highlighter Amber', 'Soft Sage'] },
    categories: ['Study tips', 'Deadlines & alerts', 'Student stories', 'How it works'],
    connections: conns(''),
    questions: [...COMMON_Q, { id: 'audience', q: 'Which student problems should each piece answer?', hint: 'Deadlines, formatting, referencing, grades…' }],
    research: ['student study tips reels', 'assignment help', 'university hacks', 'academic writing tips'],
  },
  {
    id: 'faasle', name: 'Faasle', handle: 'faasle.official',
    tagline: 'Main clothing brand storefront & lookbooks',
    font: "'Lora', Georgia, serif",
    palette: { primary: '#24344D', dominant: '#F7F5F0', light: '#F7F5F0', dark: '#231F1D', accent1: '#24344D', accent2: '#C8832A',
      names: ['Raw Cotton', 'Khaddar Sand', 'Espresso Noir', 'Heritage Indigo', 'Ochre Thread'] },
    categories: ['Lookbook', 'Fabric & GSM', 'Patchwork', 'Drops', 'Styling'],
    connections: conns('faasle.official'),
    questions: [...COMMON_Q, { id: 'products', q: 'Which garments / drops need shooting?', hint: 'SKUs, colourways, flat-lays, on-model, close-ups' }],
    shoots: [{ title: 'Faasle café / lookbook content', details: 'Faasle shots in a café setting; fashion portraits / videos with collaborators.', location: 'Café', weekday: 4, prep: 'Garments steamed and listed; models confirmed.', afterShoot: 'Select hero frames for the grid.', status: 'todo' }],
    research: ['clothing brand reels', 'lookbook video', 'streetwear pakistan', 'fabric texture reels'],
  },
  {
    id: 'faasle-tv', name: 'Faasle TV', handle: '',
    tagline: 'Episodic shows & long-form from the Faasle universe',
    font: "'Bebas Neue', 'Oswald', sans-serif",
    palette: { primary: '#14213D', dominant: '#14213D', light: '#F3F4F6', dark: '#0B0F1A', accent1: '#FCA311', accent2: '#E63946',
      names: ['Midnight Broadcast', 'Static White', 'Tube Black', 'Broadcast Gold', 'Rec Red'] },
    categories: ['Episodes', 'Trailers', 'Behind the show', 'Clips'],
    connections: conns(''),
    questions: [...COMMON_Q, { id: 'shows', q: 'Which shows / series run on Faasle TV, and how many episodes are planned?', hint: 'Series names, episode counts, release rhythm' }],
    research: ['web series reels', 'episodic short form', 'pakistani short film clips', 'series trailer hooks'],
  },
  {
    id: 'shots-by-salik', name: 'Shots by Salik', handle: '',
    tagline: 'Filmmaking BTS, lighting setups & studio visuals',
    font: "'Montserrat', system-ui, sans-serif",
    palette: { primary: '#0F5C6E', dominant: '#0F5C6E', light: '#F0F2F5', dark: '#16181A', accent1: '#E8871E', accent2: '#7A828A',
      names: ['Cinema Teal', 'Soft Diffuser White', 'Matte Rig Black', 'Amber Practical', 'Lens Titanium'] },
    categories: ['BTS', 'Lighting setups', 'Gear', 'Shot breakdowns'],
    connections: conns(''),
    questions: [...COMMON_Q, { id: 'setups', q: 'Which lighting setups / lenses should be documented?', hint: 'Key/fill/rim, focal lengths, ISO/shutter specs' }],
    research: ['lighting setup breakdown', 'cinematography bts', 'filmmaking tips reels', 'camera gear review short'],
  },
]

export const PROFILE_IDS = PROFILES.map(p => p.id)
export const getProfile = (id: string | null | undefined) => PROFILES.find(p => p.id === id) ?? null
export const envKey = (id: string) => id.toUpperCase().replace(/[^A-Z0-9]/g, '_')

export function seedCategories(p: ProfileDef): Category[] {
  const pal = p.palette
  const colors = [pal.primary, pal.accent1, pal.accent2, pal.dark, pal.dominant, pal.light]
  const SEED = '2026-01-01T00:00:00.000Z'
  return p.categories.map((name, i) => ({
    id: `cat-${p.id}-${i}`, name, description: '', rules: '', shotTypes: '', color: colors[i % colors.length], createdAt: SEED,
  }))
}

// ── colour helpers ──
const hex = (c: string) => { const h = c.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, (n & 255)] }
export function mix(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b)
  return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('')
}
export const luminance = (c: string) => { const [r, g, b] = hex(c); return (r * 299 + g * 587 + b * 114) / 1000 }
/** The profile's hero surface: its dominant colour, or its dark neutral when the dominant is a light base (e.g. raw cotton). */
export const surfaceOf = (p: ProfileDef) => (p.palette.dominant !== p.palette.light ? p.palette.dominant : p.palette.dark)
