'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import { toast } from '@/lib/toast'
import { useSession } from '@/lib/session'

export function SyncButton() {
  const profileId = useStore(s => s.profileId)
  const loadFeed = useStore(s => s.loadFeed)
  const updatedAt = useStore(s => s.feed.updatedAt)
  const [busy, setBusy] = useState(false)
  const guest = useSession(s => s.role === 'guest')

  async function run() {
    setBusy(true)
    try {
      const res = await fetch(`/api/sync?profile=${profileId}`, { method: 'POST' })
      const j = await res.json()
      const used = Object.keys(j.results ?? {})
      if (!used.length) toast('No API credentials set for this profile yet — see Connections', 'error')
      else {
        const bad = Object.entries(j.results as Record<string, { ok: boolean; errors: string[] }>).filter(([, v]) => !v.ok || v.errors.length)
        toast(bad.length ? `Synced with warnings: ${bad[0][1].errors[0]}` : `Synced ${used.join(' + ')}`, bad.length ? 'error' : undefined)
      }
      await loadFeed()
    } catch { toast('Sync failed', 'error') }
    setBusy(false)
  }

  return (
    <>
      {updatedAt && <span className="text-[11px] hidden md:inline" style={{ color: 'var(--muted)' }}>Data updated {new Date(updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>}
      {guest ? <button className="cs-btn-outline" disabled title="Live sync is for members">⟳ Sync (members)</button> :
      <button className="cs-btn" disabled={busy} onClick={run}>{busy ? 'Syncing…' : '⟳ Sync now'}</button>}
    </>
  )
}
