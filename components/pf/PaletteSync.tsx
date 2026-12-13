'use client'
import { useCallback, useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'
import { useMerged } from '@/lib/analytics'
import { DEMO_ID } from '@/lib/profiles'
import { applyPalette, type PalState } from '@/lib/paletteClient'

/**
 * Keeps the active profile's colours in step with its Instagram grid. The moment Instagram is attached (its recent posts
 * appear), or the grid changes, the palette is re-read from the pictures and the whole interface eases into it.
 * A custom palette (Palette tab) always wins; "default" keeps the built-in colours.
 */
export function PaletteSync() {
  const profileId = useStore(s => s.profileId)
  const loaded = useStore(s => s.loaded)
  const role = useSession(s => s.role)
  const { posts } = useMerged()
  const igHandle = useStore(s => s.connections.find(c => c.platform === 'instagram')?.handle ?? '')
  const [state, setState] = useState<PalState | null>(null)
  const [ready, setReady] = useState(false)
  const off = !profileId || profileId === DEMO_ID || role === 'guest' || role === 'none'

  const load = useCallback(async () => {
    if (!profileId || off) return
    try {
      const r = await fetch(`/api/palette?profile=${profileId}`, { cache: 'no-store' })
      if (!r.ok) return
      const j: PalState = await r.json()
      setState(j); applyPalette(profileId, j)
    } catch { /* keep the current colours */ } finally { setReady(true) }
  }, [profileId, off])

  useEffect(() => { setReady(false); setState(null); load() }, [load])
  useEffect(() => { const f = () => load(); window.addEventListener('cos-palette-updated', f); return () => window.removeEventListener('cos-palette-updated', f) }, [load])

  // Attaching an Instagram handle (here or earlier) registers it with the backend, which then starts syncing the profile.
  useEffect(() => {
    if (off || !loaded || !profileId) return
    const h = igHandle.replace(/^@/, '').trim()
    if (!h) return
    const key = `cos-handle:${profileId}`
    try { if (localStorage.getItem(key) === h.toLowerCase()) return } catch { /* ignore */ }
    ;(async () => {
      try {
        const cur = await fetch(`/api/handle?profile=${profileId}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null))
        if (!cur || (cur.handle ?? '').toLowerCase() !== h.toLowerCase()) {
          const r = await fetch(`/api/handle?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: h }) })
          if (!r.ok) return
        }
        try { localStorage.setItem(key, h.toLowerCase()) } catch { /* ignore */ }
        window.dispatchEvent(new Event('cos-handle-updated'))
      } catch { /* retried on the next visit */ }
    })()
  }, [off, loaded, profileId, igHandle])

  // The grid, as the pictures the sync stored (newest first).
  const sig = posts.filter(p => p.platform === 'instagram' && p.thumbnail && /^https?:/.test(p.thumbnail)).slice(0, 9).map(p => p.id).join('|')
  useEffect(() => {
    if (off || !loaded || !ready || !profileId) return
    if (!state || state.mode !== 'auto') return
    if (sig.split('|').filter(Boolean).length < 3) return                 // needs a few pictures to read a grid
    if (state.auto?.sig === sig) return
    const key = `cos-pal-try:${profileId}`
    let tried: { sig: string; t: number } | null = null
    try { tried = JSON.parse(sessionStorage.getItem(key) ?? 'null') } catch { /* ignore */ }
    if (tried && tried.sig === sig && Date.now() - tried.t < 6 * 3600_000) return
    try { sessionStorage.setItem(key, JSON.stringify({ sig, t: Date.now() })) } catch { /* ignore */ }
    ;(async () => {
      try {
        const r = await fetch(`/api/palette?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'extract' }) })
        if (!r.ok) return
        const j: PalState = await r.json()
        setState(j); applyPalette(profileId, j)
      } catch { /* try again next visit */ }
    })()
  }, [off, loaded, ready, profileId, state, sig])

  return null
}
