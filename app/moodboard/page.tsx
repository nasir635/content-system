'use client'
import { CollectionView } from '@/components/pf/poster'
import { useEffect, useRef, useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { contrast } from '@/lib/theme'
import type { MoodBoard, MoodItem } from '@/lib/types'
import { PageTop, Modal, Field, Empty } from '@/components/pf/ui'
import { pickAndUpload } from '@/components/editor/upload'
import { toast } from '@/lib/toast'

declare global { interface Window { PinUtils?: { build: () => void } } }

const sourceOf = (url: string): MoodBoard['source'] => /pinterest\.|pin\.it/i.test(url) ? 'pinterest' : /cosmos\.so/i.test(url) ? 'cosmos' : 'other'
const isPinterestBoard = (url: string) => /pinterest\.[a-z.]+\/[^/]+\/[^/]+\/?/i.test(url) && !/\/pin\//i.test(url)
const isPinterestPin = (url: string) => /pinterest\.[a-z.]+\/pin\//i.test(url)

async function preview(url: string): Promise<{ title: string; image: string; description: string }> {
  try { const r = await fetch(`/api/bookmark?url=${encodeURIComponent(url)}`); const j = await r.json(); return { title: j.title ?? url, image: j.image ?? '', description: j.description ?? '' } }
  catch { return { title: url, image: '', description: '' } }
}

function PinEmbed({ url }: { url: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const build = () => window.PinUtils?.build()
    if (window.PinUtils) { build(); return }
    let s = document.querySelector<HTMLScriptElement>('script[data-pinit]')
    if (!s) { s = document.createElement('script'); s.src = 'https://assets.pinterest.com/js/pinit.js'; s.async = true; s.dataset.pinit = '1'; document.body.appendChild(s) }
    s.addEventListener('load', build)
    return () => s?.removeEventListener('load', build)
  }, [url])
  const board = isPinterestBoard(url)
  return (
    <div ref={ref} style={{ minHeight: 200, overflow: 'hidden' }}>
      {/* eslint-disable-next-line jsx-a11y/anchor-has-content */}
      <a data-pin-do={board ? 'embedBoard' : 'embedPin'} data-pin-board-width="900" data-pin-scale-height="420" data-pin-scale-width="90" href={url} />
    </div>
  )
}

const FALLBACK = ['moodboard', 'p6', 'p3', 'p9', 'p1']

export default function MoodboardPage() {
  const profileId = useStore(s => s.profileId)
  const p = getProfile(profileId)!
  const { moodboards, moodItems } = useStore()
  const patch = useStore(s => s.patch)
  const [boardOpen, setBoardOpen] = useState(false)
  const [itemOpen, setItemOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [embedUrl, setEmbedUrl] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [moodActive, setMoodActive] = useState('')
  const sourceLabel = (x?: string) => x === 'pinterest' ? 'Pinterest boards' : x === 'cosmos' ? 'Cosmos clusters' : x === 'upload' ? 'Uploads' : 'Links and images'
  const moodCards = [
    ...moodboards.map(b => ({ id: b.id, title: b.name, image: b.image, note: b.description, collection: sourceLabel(b.source),
      tags: [<a key="o" href={b.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>Open ↗</a>, ...(b.source === 'pinterest' && (isPinterestBoard(b.url) || isPinterestPin(b.url)) ? [<button key="l" onClick={e => { e.stopPropagation(); setEmbedUrl(b.url) }}>Live preview</button>] : [])],
      onDelete: () => patch(d => ({ moodboards: d.moodboards.filter(x => x.id !== b.id) })) })),
    ...moodItems.map(it => ({ id: it.id, title: it.title || it.url, image: it.image, note: '', collection: sourceLabel(it.source),
      tags: [<a key="o" href={it.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>Open ↗</a>],
      onDelete: () => patch(d => ({ moodItems: d.moodItems.filter(x => x.id !== it.id) })) })),
  ].filter(c => !q || c.title.toLowerCase().includes(q.toLowerCase()) || c.collection.toLowerCase().includes(q.toLowerCase()))

  async function addBoard() {
    if (!url.trim()) return
    setBusy(true)
    const pv = await preview(url.trim())
    const b: MoodBoard = { id: uuid(), name: name.trim() || pv.title.slice(0, 60), source: sourceOf(url), url: url.trim(), image: pv.image, description: pv.description }
    patch(d => ({ moodboards: [...d.moodboards, b] }))
    setBusy(false); setBoardOpen(false); setUrl(''); setName(''); toast('Board linked')
  }

  async function addItem() {
    if (!url.trim()) return
    setBusy(true)
    const isImg = /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url)
    const pv = isImg ? { title: '', image: url.trim() } : await preview(url.trim())
    const it: MoodItem = { id: uuid(), kind: isImg ? 'image' : 'link', url: url.trim(), image: pv.image, title: pv.title, source: sourceOf(url) }
    patch(d => ({ moodItems: [it, ...d.moodItems] }))
    setBusy(false); setItemOpen(false); setUrl(''); toast('Added to collage')
  }

  async function upload() {
    const r = await pickAndUpload('image/*')
    if (!r) return
    patch(d => ({ moodItems: [{ id: uuid(), kind: 'image', url: r.url, image: r.url, title: r.file.name, source: 'upload' } as MoodItem, ...d.moodItems] }))
    toast('Image added')
  }

  return (
    <div className="pf-page">
      <PageTop title="Moodboard" sub={`Visual direction for ${p.name} — Pinterest boards, Cosmos clusters, loose references`}>
        <button className="cs-btn-outline" onClick={upload}>Upload image</button>
        <button className="cs-btn-outline" onClick={() => { setUrl(''); setItemOpen(true) }}>+ Image / link</button>
        <button className="cs-btn" onClick={() => { setUrl(''); setName(''); setBoardOpen(true) }}>+ Link board</button>
      </PageTop>
      <div className="pf-body space-y-6">
        <div className="pf-card flex flex-wrap items-center gap-4" style={{ padding: 14 }}>
          <div className="flex h-9 rounded-md overflow-hidden flex-1 max-w-md" style={{ minWidth: 260 }}>
            {[p.palette.dominant, p.palette.light, p.palette.dark, p.palette.accent1, p.palette.accent2].map((c, i) => <div key={i} className="flex-1 flex items-end p-1 text-[12px] font-semibold" style={{ background: c, color: contrast(c, '#000000') >= contrast(c, '#FFFFFF') ? '#000000' : '#FFFFFF' }}>{c}</div>)}
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>{p.palette.names.join(' · ')}</p>
        </div>

        <section>
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <input className="cs-input flex-1" style={{ minWidth: 200, maxWidth: 420 }} placeholder="Search boards and images…" aria-label="Search moodboard" value={q} onChange={e => setQ(e.target.value)} />
            {moodActive && <button className="pf-pill" onClick={() => setMoodActive('')}>← All collections</button>}
          </div>
          {moodCards.length === 0 ? (
            <div className="pf-card"><Empty title={moodboards.length + moodItems.length === 0 ? 'Nothing here yet' : 'No results'} hint="Link a Pinterest board or Cosmos cluster, or add images and links with the buttons above." /></div>
          ) : (
            <CollectionView items={moodCards} active={moodActive} onSelect={setMoodActive} fallback={FALLBACK} />
          )}
        </section>
      </div>

      <Modal open={!!embedUrl} onClose={() => setEmbedUrl(null)} title="Live Pinterest preview" width={900}>{embedUrl && <PinEmbed url={embedUrl} />}</Modal>

      <Modal open={boardOpen} onClose={() => setBoardOpen(false)} title="Link a Pinterest board or Cosmos cluster">
        <Field label="URL"><input autoFocus className="cs-input" placeholder="https://www.pinterest.com/you/board-name/  or  https://www.cosmos.so/…" value={url} onChange={e => setUrl(e.target.value)} /></Field>
        <Field label="Name (optional)"><input className="cs-input" value={name} onChange={e => setName(e.target.value)} /></Field>
        <button className="cs-btn w-full" disabled={busy} onClick={addBoard}>{busy ? 'Fetching preview…' : 'Link board'}</button>
      </Modal>
      <Modal open={itemOpen} onClose={() => setItemOpen(false)} title="Add to collage">
        <Field label="Image URL or page link"><input autoFocus className="cs-input" placeholder="https://…" value={url} onChange={e => setUrl(e.target.value)} /></Field>
        <button className="cs-btn w-full" disabled={busy} onClick={addItem}>{busy ? 'Fetching…' : 'Add'}</button>
      </Modal>
    </div>
  )
}
