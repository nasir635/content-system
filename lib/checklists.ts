import type { CheckPhase } from './types'

// Source: the "Analysis of reels" checklists in Notion (Before scripting / Before posting / After posting).
export interface CheckItem { id: string; title: string; text: string }
export interface CheckSection { id: string; title: string; items: CheckItem[] }

export const BEFORE_SCRIPT: CheckSection[] = [
  { id: 'bs1', title: '1. 10–15 Reference Post Deconstruction', items: [
    { id: 'bs1a', title: 'Format Audit', text: 'Identify the dominant visual delivery across 10–15 top-performing posts on the same topic (talking head with B-roll, voiceover essay, street/location documentary, split-screen breakdown, or text-on-screen visual).' },
    { id: 'bs1b', title: 'Hook Pattern Extraction', text: 'Log the exact first 3 seconds of all 15 references across three layers — visual hook (what moves/appears), spoken hook (exact opening sentence), text hook (3–6 words in safe zones). Use the table below.' },
    { id: 'bs1c', title: 'Storytelling Pacing', text: 'Note how often the visual changes (average shot length), how tension is maintained mid-video (open loops, “but here is what people miss”), and whether pacing relies on deliberate stillness or rapid cuts.' },
    { id: 'bs1d', title: 'Payoff & Loop Mechanics', text: 'Identify how the video resolves: an emotional punch, a surprising historical/cultural fact, or a seamless audio loop back to the opening line.' },
  ] },
  { id: 'bs2', title: '2. Brand & Series Alignment', items: [
    { id: 'bs2a', title: 'Pillar Check', text: 'Confirm the idea fits an established content series or core thematic pillar rather than being a random one-off.' },
    { id: 'bs2b', title: '10-Rep Tracker', text: 'Log which iteration this post is (e.g. Rep 4 of 10) for this format/topic. Do not abandon a format before 10 genuine attempts unless data proves a structural flaw.' },
    { id: 'bs2c', title: 'Perspective Filter', text: 'Define your specific angle — what makes your observation distinct from generic educational summaries?' },
  ] },
  { id: 'bs3', title: '3. Trial Reels Variation Blueprint', items: [
    { id: 'bs3a', title: 'Variable Isolation', text: 'Choose ONE variable to test. Option A (recommended first): same core story, film 2–3 distinct first-3-second openings. Option B: same footage/topic, re-angle the thesis or emotional framing.' },
    { id: 'bs3b', title: 'Variant Cap', text: 'Lock in 2 to 3 variations maximum per piece to avoid diluting test impressions.' },
  ] },
  { id: 'bs4', title: '4. Conversion & CTA Architecture', items: [
    { id: 'bs4a', title: 'Earned Reason to Follow', text: 'Tie the CTA to the specific series or journey (“Follow to see Part 4 as we document…”) rather than a generic “Follow for more”.' },
    { id: 'bs4b', title: 'Single-Action Focus', text: 'Pick one primary conversion goal per post: Follow (series/identity), Save (high-density reference), or Share/DM (relatable emotion/cultural pride).' },
  ] },
]

export const BEFORE_POST: CheckSection[] = [
  { id: 'bp1', title: '1. First 3-Second Retention Check', items: [
    { id: 'bp1a', title: 'Mute Test', text: 'Watch the first 3 seconds with zero sound. Do movement, framing and on-screen text alone compel a stop?' },
    { id: 'bp1b', title: 'Zero-Fluff Entry', text: 'No throat-clearing, greeting (“Hey guys”), or slow fade-in before the hook lands.' },
    { id: 'bp1c', title: 'Safe-Zone Check', text: 'All on-screen text, captions and focal points sit inside Instagram’s UI safe zones (away from right-side icons, bottom caption block, top bar).' },
  ] },
  { id: 'bp2', title: '2. Signature Editing & Visual Craft', items: [
    { id: 'bp2a', title: 'Color & Contrast Consistency', text: 'Skin tones, shadow depth and palette match your signature visual standard so the grid and feed feel cohesive.' },
    { id: 'bp2b', title: 'Deliberate Rhythm', text: 'Every cut or hold serves the narrative — no accidental dead air; intentional pauses left intact where emotional weight needs room.' },
    { id: 'bp2c', title: 'Cover Frame Design', text: 'Clean, high-contrast cover frame with minimal readable typography that looks intentional on the grid.' },
  ] },
  { id: 'bp3', title: '3. Audio Engineering', items: [
    { id: 'bp3a', title: 'Dialogue Clarity', text: 'Spoken voice sits cleanly between −6 dB and −12 dB, room echo removed, crisp vocal presence.' },
    { id: 'bp3b', title: 'Music & Silence Balance', text: 'Background music low (−22 dB to −28 dB under speech) with flat dynamics; intentional pockets of silence emphasise key lines.' },
    { id: 'bp3c', title: 'Phone Speaker Test', text: 'Export and play through a standard phone speaker at 50% volume — not just studio headphones — to catch muddiness or harshness.' },
  ] },
  { id: 'bp4', title: '4. 48-Hour Trial Reels Gate', items: [
    { id: 'bp4a', title: 'Trial Upload', text: 'Publish the 2–3 variations to Trial Reels (non-followers only) at least 48 hours before main-grid release.' },
    { id: 'bp4b', title: '48-Hour Winner Metrics', text: 'Compare variants strictly on 3-Second Hold Rate (thumb-stop) and Average Watch Time / Completion Rate.' },
    { id: 'bp4c', title: 'Promotion Decision', text: 'Promote only the winning variation to the main grid — or revise the hook and re-test if all variants fall below your baseline hold rate.' },
  ] },
  { id: 'bp5', title: '5. Metadata & Distribution Prep', items: [
    { id: 'bp5a', title: 'SEO Caption', text: 'First line reinforces the hook and naturally includes searchable keywords for Instagram’s topic indexing.' },
    { id: 'bp5b', title: 'Pinned Comment', text: 'Prepare a seed comment that sparks discussion or adds a behind-the-scenes detail.' },
  ] },
]

export const AFTER_POST: CheckSection[] = [
  { id: 'ap1', title: '1. Where did it succeed or fail? (Funnel diagnosis)', items: [
    { id: 'ap1a', title: 'Stage A — Reach & Hook (3-second hold rate)', text: 'Below ~30–35%: hook failure — the opening frame, text or line failed to stop the scroll. Above ~40%: hook success — packaging worked.' },
    { id: 'ap1b', title: 'Stage B — Retention graph (drop-off curve)', text: 'Sharp cliff at 3–6s: bait-and-switch, body didn’t pay off the hook. Gradual mid-video slide: pacing fatigue, needed a visual reset / re-hook around 10–15s. High completion / rewatches: story & payoff success.' },
    { id: 'ap1c', title: 'Stage C — Engagement signals (shares & saves vs likes)', text: 'High shares/DM sends: emotional resonance or identity signalling (drives non-follower reach). High saves: perceived depth or aesthetic/educational value.' },
  ] },
  { id: 'ap2', title: '2. Profile visit-to-follow conversion audit', items: [
    { id: 'ap2a', title: 'Benchmark Check', text: 'Profile conversion = (new follows ÷ profile visits) × 100. Aim for 10%–20%+. 1,000 visits and fewer than 50–80 follows means the video worked but the storefront leaked traffic.' },
    { id: 'ap2b', title: 'Expectation Mismatch', text: 'Did the viral Reel promise a style/topic that your top 9 grid posts and pinned Reels do not reflect?' },
    { id: 'ap2c', title: 'Bio Clarity', text: 'Does the bio state in one line who this page is for and what ongoing story/series they get by following?' },
    { id: 'ap2d', title: 'Pinned Post Gap', text: 'Do your 3 pinned posts represent your absolute best work and clearly anchor your core series?' },
  ] },
]

export const SCENARIOS: Record<string, { name: string; action: string }> = {
  '1': { name: 'High Reach + High Follows (Outlier Winner)', action: 'Double down. Make a direct sequel, Part 2 or tighter spin-off using the exact same hook structure and visual pacing within 3–5 days.' },
  '2': { name: 'High Reach + Low Follows', action: 'Keep format, fix the bridge. Keep the winning topic/hook style, tighten the ending CTA to tie directly to your series, and optimise pinned grid posts before the next upload.' },
  '3': { name: 'Low Reach + High Watch Time (on people who stayed)', action: 'Keep the core script, fix the hook only. The story works but the packaging didn’t earn clicks — re-shoot only the first 3 seconds on the next rep.' },
  '4': { name: 'Low Reach + Low Retention (Reps 1–9)', action: 'Isolate & adjust ONE variable. Don’t scrap the format yet — change only the hook angle, length or pacing on the next rep until all 10 reps are done.' },
  '5': { name: 'Completed all 10 reps without traction', action: 'Retire or pivot. Run a post-mortem across all 10 data points, extract any micro-element that worked (framing, audio style) and shift to a new format hypothesis.' },
}

export const SECTIONS: Record<CheckPhase, CheckSection[]> = {
  'before-script': BEFORE_SCRIPT, 'before-post': BEFORE_POST, 'after-post': AFTER_POST,
}
export const PHASE_META: Record<CheckPhase, { title: string; sub: string; noun: string }> = {
  'before-script': { title: 'Before Writing', sub: 'Research & plan before a single line of the script is written', noun: 'script plan' },
  'before-post': { title: 'Before Posting', sub: 'Analyse the finished video before it goes live', noun: 'pre-post check' },
  'after-post': { title: 'After Posting', sub: 'Diagnose what happened and decide the next video', noun: 'post-mortem' },
}
