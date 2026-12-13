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
      if (!used.length) {
        const r2 = await fetch(`/api/handle?profile=${profileId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sync' }) })
        const j2 = await r2.json().catch(() => ({}))
        if (r2.ok) { toast('Sync requested. Fresh stats will appear here within about 30 minutes.'); window.dispatchEvent(new Event('cos-handle-updated')) }
        else toast(j2.error === 'Add an Instagram handle first' ? 'Add this profile\'s Instagram handle on Connections first.' : (j2.error || 'Could not request a sync'), 'error')
      }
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
