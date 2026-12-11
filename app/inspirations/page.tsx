'use client'
import { Bento, VCard } from '@/components/pf/bento'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { AddInspirationModal } from '@/components/AddInspirationModal'
import { Tabs } from '@/components/Tabs'
import { CardSkeletonGrid } from '@/components/Skeleton'
import { toast } from '@/lib/toast'
import type { Inspiration } from '@/lib/types'

const FALLBACK = ['inspirations', 'p1', 'p9', 'moodboard', 'p6', 'p3']

function label(i: Inspiration): string {
  if (i.title) return i.title
  if (i.howToUse) return i.howToUse.slice(0, 60)
  try { return new URL(i.url).hostname.replace('www.', '') } catch { return i.url }
}


export default function InspirationsPage() {
  const { inspirations, addInspiration, addReference, deleteInspiration, loaded } = useStore()
  const router = useRouter()
  const [search, setSearch]       = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [addOpen, setAddOpen]     = useState(false)

  const categories = useMemo(() =>
    Array.from(new Set(inspirations.map(i => i.category).filter(Boolean))).sort()
  , [inspirations])

  const filtered = useMemo(() => {
    let list = inspirations
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(i => i.howToUse.toLowerCase().includes(q) || i.url.toLowerCase().includes(q) || (i.title ?? '').toLowerCase().includes(q) || i.tags.some(t => t.toLowerCase().includes(q)))
    }
    if (filterCat) list = list.filter(i => i.category === filterCat)
    return list
  }, [inspirations, search, filterCat])

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <div className="sticky top-0 z-30" style={{ background: 'var(--topbar)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 max-w-5xl mx-auto">
          <h1 className="pf-h1">Inspirations</h1>
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'var(--card)', border: '1.5px solid var(--border)', minWidth: 0, flex: '1 1 180px', minHeight: 44 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search inspirations…" className="flex-1 bg-transparent outline-none text-sm" style={{ color: 'var(--text)' }} />
              {search && (
                <button onClick={() => setSearch('')}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            <button className="cs-btn flex items-center gap-1.5" onClick={() => setAddOpen(true)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Inspiration
            </button>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="px-6 max-w-5xl mx-auto">
            <Tabs
              tabs={[{ key: '', label: 'All' }, ...categories.map(c => ({ key: c, label: c }))]}
              active={filterCat}
              onChange={setFilterCat}
            />
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {!loaded ? (
          <CardSkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-32 gap-3 text-center">
            <div className="w-14 h-14 rounded-lg flex items-center justify-center" style={{ background: 'var(--bg-soft2)' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" strokeWidth="1.5" strokeLinecap="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 015 11.95V17a1 1 0 01-1 1H8a1 1 0 01-1-1v-3.05A7 7 0 0112 2z"/></svg>
            </div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{inspirations.length === 0 ? 'No inspirations yet' : 'No results'}</p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>{inspirations.length === 0 ? 'Paste a reel or any link, note how you’ll use it, and add reference shots.' : 'Try clearing the filter.'}</p>
            {inspirations.length === 0 && <button className="cs-btn mt-1" onClick={() => setAddOpen(true)}>Add first inspiration</button>}
          </div>
        ) : (
          <Bento>
            {filtered.map((it, idx) => {
              const cover = it.coverImage || it.screenshots?.[0]?.imageUrl
              return (
                <VCard key={it.id} i={idx} n={filtered.length} photo={cover || FALLBACK[idx % FALLBACK.length]} tag={it.category || undefined} onClick={() => router.push(`/inspirations/${it.id}`)}>
                  <div className="flex items-start gap-2">
                    <h3 className="flex-1">{label(it)}</h3>
                    <button className="text-xs" style={{ color: 'var(--muted)' }} onClick={e => { e.stopPropagation(); deleteInspiration(it.id) }} aria-label="Delete inspiration">Delete</button>
                  </div>
                  {it.howToUse && <p className="text-[13px] mt-2" style={{ color: 'var(--text-2)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}>{it.howToUse}</p>}
                  <div className="flex items-center justify-between mt-auto pt-3">
                    <span className="text-[11.5px]" style={{ color: 'var(--faint)' }}>{new Date(it.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    {it.screenshots?.length > 0 ? <span className="chip">{it.screenshots.length} shot{it.screenshots.length > 1 ? 's' : ''}</span> : <span />}
                  </div>
                </VCard>
              )
            })}
          </Bento>
        )}
      </div>

      <AddInspirationModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={(inspiration, refs) => {
          addInspiration(inspiration)
          refs.forEach(addReference)
          setAddOpen(false)
          toast('Inspiration saved')
          router.push(`/inspirations/${inspiration.id}`)
        }}
      />
    </div>
  )
}
