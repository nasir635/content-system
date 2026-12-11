'use client'
import { useEffect, useRef, useState } from 'react'
import Masonry from 'react-masonry-css'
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
  const [embedFor, setEmbedFor] = useState<string | null>(null)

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
        <div className="pf-card flex items-center gap-4" style={{ padding: 14 }}>
          <div className="flex h-9 rounded-md overflow-hidden flex-1 max-w-md">
            {[p.palette.dominant, p.palette.light, p.palette.dark, p.palette.accent1, p.palette.accent2].map((c, i) => <div key={i} className="flex-1 flex items-end p-1 text-[12px] font-semibold" style={{ background: c, color: contrast(c, '#20211F') >= contrast(c, '#FFFFFF') ? '#20211F' : '#FFFFFF' }}>{c}</div>)}
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>{p.palette.names.join(' · ')}</p>
        </div>

        <section>
          <p className="pf-label mb-3">Boards</p>
          {moodboards.length === 0 ? (
            <div className="pf-card"><Empty title="No boards linked" hint="Paste a Pinterest board or a Cosmos cluster URL. Pinterest boards show a live embedded preview; Cosmos shows its cover image with a link out." /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {moodboards.map(b => (
                <div key={b.id} className="pf-card" style={{ padding: 0, overflow: 'hidden' }}>
                  {embedFor === b.id && b.source === 'pinterest' ? <div className="p-3"><PinEmbed url={b.url} /></div> : (
                    b.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={b.image} alt={b.name} style={{ width: '100%', height: 220, objectFit: 'cover' }} />
                      : <div style={{ height: 120, background: 'var(--pf-light)' }} className="flex items-center justify-center text-xs">{b.source === 'cosmos' ? 'Cosmos cluster' : 'No preview image'}</div>
                  )}
                  <div className="p-3 flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold truncate" style={{ color: 'var(--pf-dark)' }}>{b.name}</p>
                      <p className="text-[11px] capitalize" style={{ color: 'var(--muted)' }}>{b.source}</p>
                    </div>
                    {b.source === 'pinterest' && (isPinterestBoard(b.url) || isPinterestPin(b.url)) && <button className="pf-pill" onClick={() => setEmbedFor(embedFor === b.id ? null : b.id)}>{embedFor === b.id ? 'Hide live' : 'Live preview'}</button>}
                    <a className="pf-pill" href={b.url} target="_blank" rel="noreferrer">Open ↗</a>
                    <button style={{ color: 'var(--muted)' }} onClick={() => patch(d => ({ moodboards: d.moodboards.filter(x => x.id !== b.id) }))}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <p className="pf-label mb-3">Collage</p>
          {moodItems.length === 0 ? (
            <div className="pf-card"><Empty title="Nothing in the collage yet" hint="Add image URLs, links with a cover image, or upload files." /></div>
          ) : (
            <Masonry breakpointCols={{ default: 4, 1100: 3, 700: 2 }} className="my-masonry-grid" columnClassName="my-masonry-grid-column">
              {moodItems.map(it => (
                <div key={it.id} className="rounded-lg overflow-hidden relative group" style={{ border: '1px solid var(--border)', background: 'var(--card)' }}>
                  {it.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <a href={it.url} target="_blank" rel="noreferrer"><img src={it.image} alt={it.title ?? ''} style={{ width: '100%', display: 'block' }} /></a>
                    : <a href={it.url} target="_blank" rel="noreferrer" className="block p-4 text-xs break-all" style={{ color: 'var(--pf-primary)' }}>{it.title || it.url}</a>}
                  <button className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full text-xs opacity-0 group-hover:opacity-100" style={{ background: 'rgba(0,0,0,.6)', color: '#fff' }}
                    onClick={() => patch(d => ({ moodItems: d.moodItems.filter(x => x.id !== it.id) }))}>✕</button>
                </div>
              ))}
            </Masonry>
          )}
        </section>
      </div>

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
