'use client'
import { useEffect, useMemo, useState } from 'react'
import { img } from '@/lib/cine'
import { useDesign } from '@/lib/design'

const src = (p: string) => (/^(https?:|\/|data:)/.test(p) ? p : img(p))

/** Tall photo card: the picture fades into a tinted base with title, price-style pill, text, tags and one big button. */
export function PosterCard({ photo, title, badge, desc, tags, action, onAction, onClick, onDelete, extra }: {
  photo: string; title: string; badge?: React.ReactNode; desc?: string; tags?: React.ReactNode[]
  action: string; onAction?: () => void; onClick?: () => void; onDelete?: () => void; extra?: React.ReactNode
}) {
  useDesign(s => s.rev)
  return (
    <div className="pc" style={{ ['--img' as string]: `url(${src(photo)})` }} onClick={onClick ?? onAction}>
      {onDelete && <button className="pc-x" aria-label={`Delete ${title}`} onClick={e => { e.stopPropagation(); onDelete() }}>✕</button>}
      <div className="pc-body">
        <div className="pc-head"><h3>{title}</h3>{badge && <span className="pc-badge">{badge}</span>}</div>
        {desc && <p className="pc-desc">{desc}</p>}
        {!!tags?.length && <div className="pc-tags">{tags.map((t, i) => <span key={i}>{t}</span>)}</div>}
        <button className="pc-btn" onClick={e => { e.stopPropagation(); onAction?.() }}>{action}</button>
        {extra}
      </div>
    </div>
  )
}

export const PosterGrid = ({ children }: { children: React.ReactNode }) => <div className="pcg">{children}</div>

/** A collection: a stacked, rounded card with a photo, a small label and a line of text. */
export function CollectionCard({ photo, label, name, text, onClick }: { photo: string; label: string; name: string; text: string; onClick: () => void }) {
  useDesign(s => s.rev)
  return (
    <button className="cc" onClick={onClick} style={{ ['--img' as string]: `url(${src(photo)})` }}>
      <span className="cc-photo" aria-hidden />
      <span className="cc-label">{label}</span>
      <span className="cc-text"><b>{name}</b>{text && <>: {text}</>}</span>
    </button>
  )
}

export function Lightbox({ image, title, note, onClose, onDetails }: { image: string; title: string; note?: string; onClose: () => void; onDetails?: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <button className="lb-x" aria-label="Close" onClick={onClose}>✕</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(image)} alt={title} onClick={e => e.stopPropagation()} />
      <div className="lb-cap" onClick={e => e.stopPropagation()}>
        <b>{title}</b>{note && <span>{note}</span>}
        <div className="flex gap-2 mt-2 justify-center">
          {onDetails && <button className="pc-btn lb-btn" onClick={onDetails}>Open details</button>}
          <a className="pc-btn lb-btn" href={src(image)} target="_blank" rel="noreferrer">Full size ↗</a>
        </div>
      </div>
    </div>
  )
}

export type CItem = {
  id: string; title: string; image?: string; note?: string; collection: string
  tags?: React.ReactNode[]; badge?: React.ReactNode; onDetails?: () => void; onDelete?: () => void
}

/** Collections first; choose one to see its stack of cards, each with a View button that opens the full-size image. */
export function CollectionView({ items, active, onSelect, fallback }: { items: CItem[]; active: string; onSelect: (c: string) => void; fallback: string[] }) {
  const [view, setView] = useState<CItem | null>(null)
  const groups = useMemo(() => {
    const m = new Map<string, CItem[]>()
    items.forEach(it => { const k = it.collection || 'Uncategorised'; m.set(k, [...(m.get(k) ?? []), it]) })
    return Array.from(m.entries())
  }, [items])
  const fb = (i: number) => fallback[i % fallback.length]
  const cur = active ? groups.find(([k]) => k === active)?.[1] : undefined

  return (
    <>
      {cur ? (
        <>
          <button className="pf-pill mb-4" onClick={() => onSelect('')}>← All collections</button>
          <PosterGrid>
            {cur.map((it, i) => (
              <PosterCard key={it.id} photo={it.image || fb(i)} title={it.title} badge={it.badge} desc={it.note} tags={[active, ...(it.tags ?? [])]}
                action="View" onAction={() => setView(it)} onDelete={it.onDelete} />
            ))}
          </PosterGrid>
        </>
      ) : (
        <div className="ccg">
          {groups.map(([name, list], i) => (
            <CollectionCard key={name} photo={list.find(x => x.image)?.image || fb(i)} label={`Collection ${i + 1} · ${list.length} ${list.length === 1 ? 'card' : 'cards'}`}
              name={name} text={list.slice(0, 3).map(x => x.title).join(', ')} onClick={() => onSelect(name)} />
          ))}
        </div>
      )}
      {view && <Lightbox image={view.image || fb(0)} title={view.title} note={view.note} onClose={() => setView(null)} onDetails={view.onDetails} />}
    </>
  )
}
