// Optional brain. Tries free-tier providers in order; every one needs only a free sign-up, none needs a card.
// With no key at all it returns null and callers use their built-in (non-AI) fallback.
//   OPENROUTER_API_KEY  openrouter.ai/keys  (models ending in ":free", incl. image-capable; default model "openrouter/free")
//   GROQ_API_KEY        console.groq.com/keys (text only)
//   GEMINI_API_KEY      aistudio.google.com   (only where Google offers a free tier in your country)
export interface AiOpts { json?: boolean; images?: string[] /* base64 jpeg */ }

export const aiAvailable = () => !!(process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY)
export const aiProvider = () => process.env.OPENROUTER_API_KEY ? 'openrouter' : process.env.GROQ_API_KEY ? 'groq' : process.env.GEMINI_API_KEY ? 'gemini' : null

async function chat(url: string, key: string, model: string, prompt: string, o: AiOpts, extra: Record<string, string> = {}) {
  const content: unknown = o.images?.length
    ? [...o.images.map(d => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${d}` } })), { type: 'text', text: prompt }]
    : prompt
  const r = await fetch(url, {
    method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, ...extra },
    body: JSON.stringify({ model, messages: [{ role: 'user', content }], temperature: 0.7, ...(o.json ? { response_format: { type: 'json_object' } } : {}) }),
  })
  const j = await r.json()
  return (j.choices?.[0]?.message?.content as string | undefined) ?? null
}

async function gem(key: string, prompt: string, o: AiOpts) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const parts = [...(o.images ?? []).map(d => ({ inline_data: { mime_type: 'image/jpeg', data: d } })), { text: prompt }]
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(90000),
    body: JSON.stringify({ contents: [{ parts }], generationConfig: o.json ? { responseMimeType: 'application/json' } : {} }),
  })
  const j = await r.json()
  return (j.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') as string | undefined) ?? null
}

/** JSON mode sometimes comes back fenced or chatty; pull out the first JSON value. */
export const jsonOf = (s: string | null): unknown => {
  if (!s) return null
  const m = s.match(/[\[{][\s\S]*[\]}]/)
  try { return m ? JSON.parse(m[0]) : null } catch { return null }
}

export async function ai(prompt: string, o: AiOpts = {}): Promise<string | null> {
  const tries: (() => Promise<string | null>)[] = []
  if (process.env.OPENROUTER_API_KEY) tries.push(() => chat('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY!, process.env.OPENROUTER_MODEL || 'openrouter/free', prompt, o, { 'x-title': 'Content OS' }))
  if (process.env.GROQ_API_KEY) tries.push(() => chat('https://api.groq.com/openai/v1/chat/completions', process.env.GROQ_API_KEY!, process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', prompt, { ...o, images: undefined }))
  if (process.env.GEMINI_API_KEY) tries.push(() => gem(process.env.GEMINI_API_KEY!, prompt, o))
  for (const t of tries) { try { const out = await t(); if (out) return out } catch { /* next provider */ } }
  return null
}
