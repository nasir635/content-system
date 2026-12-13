'use client'
import { useCallback, useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { getProfile, PROFILES } from '@/lib/profiles'
import { useMerged } from '@/lib/analytics'
import { PageTop } from '@/components/pf/ui'
import { toast } from '@/lib/toast'
import { applyPalette, effectivePalette, type PalState } from '@/lib/paletteClient'
import { contrastRatio, isHex } from '@/lib/palette'

const ROLES = [
  ['primary', 'Primary', 'Buttons, links and highlights'],
  ['dominant', 'Dominant', 'The colour the profile is known by'],
  ['light', 'Light', 'Soft backgrounds and cards'],
  ['dark', 'Dark', 'Deep text and heavy surfaces'],
  ['accent1', 'Accent 1', 'Charts and tags'],
  ['accent2', 'Accent 2', 'Contrast moments'],
] as const
type Role = (typeof ROLES)[number][0]
type Cols = Record<Role, string>

const pick = (p: { primary: string; dominant: string; light: string; dark: string; accent1: string; accent2: string }): Cols => ({ primary: p.primary, dominant: p.dominant, light: p.light, dark: p.dark, accent1: p.accent1, accent2: p.accent2 })

function Swatches({ c, names }: { c: Cols; names?: string[] }) {
  return (
    <div>
      <div className="flex h-14 rounded-lg overflow-hidden" style={{ border: '1px solid var(--border-strong)' }}>
        <span style={{ flex: 5, background: c.dominant }} /><span style={{ flex: 2, background: c.light }} /><span style={{ flex: 2, background: c.dark }} />
        <span style={{ flex: 1.5, background: c.accent1 }} /><span style={{ flex: 1.5, background: c.accent2 }} />
      </div>
      {names && <p className="text-xs mt-1.5" style={{ color: 'var(--muted)' }}>{names.join(' · ')}</p>}
    </div>
  )
}

export default function PalettePage() {
  const profileId = useStore(s => s.profileId)!
  const p = getProfile(profileId)
  const builtIn = PROFILES.find(x => x.id === profileId)?.palette ?? p?.palette
  const { posts } = useMerged()
  const [d, setD] = useState<PalState | null>(null)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Cols | null>(null)

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/palette?profile=${profileId}`, { cache: 'no-store' })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not load')
      const j: PalState = await r.json(); setD(j)
    } catch (e) { toast((e as Error).message, 'error') }
  }, [profileId])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (d && !draft) { const e = effectivePalette(d) ?? builtIn; if (e) setDraft(pick(e)) } }, [d, draft, builtIn])

  async function act(body: Record<string, unknown>, ok: string) {
    setBusy(true)
    try {
      const r = await fetch(`/api/palette?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Failed')
      setD(j); applyPalette(profileId, j); toast(ok)
      const e = effectivePalette(j) ?? builtIn; if (e) setDraft(pick(e))
      window.dispatchEvent(new Event('cos-palette-updated'))
    } catch (e) { toast((e as Error).message, 'error') }
    setBusy(false)
  }

  if (!p || !builtIn) return null
  const thumbs = posts.filter(x => x.platform === 'instagram' && x.thumbnail && /^https?:/.test(x.thumbnail)).slice(0, 9)
  const mode = d?.mode ?? 'auto'
  const eff = effectivePalette(d)
  const shown = pick(eff ?? builtIn)
  const valid = draft && ROLES.every(([k]) => isHex(draft[k]))

  return (
    <div className="pf-page">
      <PageTop title="Color palette" sub={`Colours of ${p.name}, read from its Instagram grid or set by you`}>
        <button className="cs-btn-outline" disabled={busy} onClick={() => act({ action: 'extract' }, 'Palette read from your grid')}>{busy ? 'Reading…' : '⟳ Re-read my grid'}</button>
      </PageTop>
      <div className="pf-body space-y-5">

        <div className="pf-card">
          <h3>Current palette</h3>
          <p className="text-xs mt-1 mb-3" style={{ color: 'var(--muted)' }}>
            {mode === 'custom' ? 'Your own palette is active.' : mode === 'auto' ? (d?.auto ? `Read from your Instagram grid (${d.auto.count} recent pictures, ${new Date(d.auto.at).toLocaleDateString()}). It updates by itself when your grid changes.` : 'Waiting for your Instagram grid. Attach Instagram and sync, and the colours follow it automatically.') : 'Built-in colours of this profile.'}
          </p>
          <Swatches c={shown} names={(eff ?? builtIn).names} />
        </div>

        <div className="pf-card">
          <h3>Where the colours come from</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
            {([['auto', 'My Instagram grid', 'Always rich shades of the colours your grid actually uses. Updates automatically.'], ['custom', 'My own palette', 'Set every colour yourself below. Stays until you switch back.'], ['default', 'Built-in colours', 'The profile\'s original palette.']] as const).map(([m, t, sub]) => (
              <button key={m} onClick={() => act({ action: 'mode', mode: m }, `Using ${t.toLowerCase()}`)} disabled={busy || (m === 'custom' && !d?.custom)}
                className="text-left rounded-lg p-3" style={{ background: 'transparent', border: `2px solid ${mode === m ? 'var(--pf-primary)' : 'var(--border-strong)'}` }}>
                <p className="text-[13px] font-bold" style={{ color: 'var(--text)' }}>{mode === m ? '● ' : '○ '}{t}</p>
                <p className="text-[12px] mt-1" style={{ color: 'var(--text-2)' }}>{sub}{m === 'custom' && !d?.custom ? ' (save one below first)' : ''}</p>
              </button>
            ))}
          </div>
          {thumbs.length > 0 && (
            <div className="mt-4">
              <p className="text-[11px] font-bold tracking-widest mb-2" style={{ color: 'var(--muted)' }}>YOUR GRID, AS READ</p>
              <div className="grid grid-cols-9 gap-1" style={{ maxWidth: 520 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {thumbs.map(t => <img key={t.id} src={t.thumbnail} alt="" className="w-full aspect-square object-cover rounded" loading="lazy" referrerPolicy="no-referrer" />)}
              </div>
            </div>
          )}
        </div>

        {draft && (
          <div className="pf-card">
            <h3>Set my own palette</h3>
            <p className="text-xs mt-1 mb-3" style={{ color: 'var(--muted)' }}>Pick any colours you like. Saving switches this profile to your palette.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLES.map(([k, label, hint]) => (
                <label key={k} className="flex items-center gap-3 rounded-lg p-3" style={{ border: '1px solid var(--border-strong)' }}>
                  <input type="color" value={isHex(draft[k]) ? draft[k] : '#000000'} onChange={e => setDraft({ ...draft, [k]: e.target.value })} style={{ width: 44, height: 44, border: 0, background: 'none', padding: 0 }} aria-label={`${label} colour`} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13px] font-bold" style={{ color: 'var(--text)' }}>{label}</span>
                    <span className="block text-[11px]" style={{ color: 'var(--muted)' }}>{hint}</span>
                  </span>
                  <input className="cs-input" style={{ width: 96, fontFamily: 'monospace' }} value={draft[k]} onChange={e => setDraft({ ...draft, [k]: e.target.value })} aria-label={`${label} hex`} />
                </label>
              ))}
            </div>
            <div className="mt-4"><Swatches c={valid ? draft : shown} /></div>
            {valid && contrastRatio(draft.primary, '#FFFFFF') < 4.5 && <p className="text-xs mt-2" style={{ color: 'var(--text-2)' }}>Your primary is light for white text. Buttons will use a slightly darker shade of it so labels stay readable.</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              <button className="cs-btn" disabled={busy || !valid} onClick={() => act({ action: 'custom', palette: draft }, 'Your palette is saved and active')}>Save my palette</button>
              <button className="cs-btn-outline" disabled={busy} onClick={() => setDraft(pick(builtIn))}>Start from built-in colours</button>
              {d?.auto && <button className="cs-btn-outline" disabled={busy} onClick={() => setDraft(pick(d.auto!))}>Start from my grid</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
