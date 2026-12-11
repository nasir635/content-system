'use client'
import { Bento, VCard } from '@/components/pf/bento'
import { useState, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { Tabs } from '@/components/Tabs'
import { CardSkeletonGrid } from '@/components/Skeleton'
import { toast } from '@/lib/toast'
import type { Reference } from '@/lib/types'
import { v4 as uuid } from 'uuid'

const BREAKPOINT_COLS = { default: 3, 1024: 2, 640: 1 }

const FALLBACK = ['references', 'moodboard', 'p3', 'p1', 'scripts', 'p6']

export default function ReferencesPage() {
  const { references, addReference, deleteReference, loaded } = useStore()
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [search, setSearch]       = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [addOpen, setAddOpen]     = useState(false)

  // Derive unique categories from existing references
  const categories = useMemo(() =>
    Array.from(new Set(references.map(r => r.category).filter(Boolean))).sort()
  , [references])

  const filtered = useMemo(() => {
    let r = references
    if (search)    r = r.filter(x => x.title.toLowerCase().includes(search.toLowerCase()) || x.note.toLowerCase().includes(search.toLowerCase()))
    if (filterCat) r = r.filter(x => x.category === filterCat)
    return r
  }, [references, search, filterCat])

  // ── Add modal state ──
  const [form, setForm] = useState({
    title: '', imageUrl: '', note: '', category: '', tags: '',
  })
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview]     = useState('')

  function resetForm() {
    setForm({ title: '', imageUrl: '', note: '', category: '', tags: '' })
    setPreview('')
    setAddOpen(false)
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    // Show local preview immediately
    const reader = new FileReader()
    reader.onload = ev => setPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
    // Upload to Vercel Blob
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/references/upload', { method: 'POST', body: fd })
      if (res.ok) {
        const { url } = await res.json()
        setForm(f => ({ ...f, imageUrl: url }))
      } else {
        // Fallback: use base64 data URL for local-only storage
        setForm(f => ({ ...f, imageUrl: preview }))
      }
    } catch {
      setForm(f => ({ ...f, imageUrl: preview }))
    }
    setUploading(false)
  }

  function handleUrlBlur() {
    if (form.imageUrl.startsWith('http')) setPreview(form.imageUrl)
  }

  function saveReference() {
    if (!form.title.trim()) return
    const now = new Date().toISOString()
    const r: Reference = {
      id: uuid(),
      title: form.title.trim(),
      imageUrl: form.imageUrl || preview,
      note: form.note.trim(),
      category: form.category.trim().toLowerCase(),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      createdAt: now,
      updatedAt: now,
    }
    addReference(r)
    toast('Reference added')
    resetForm()
  }

  function remove(id: string) { deleteReference(id); toast('Reference deleted') }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>

      {/* ── TOP HEADER ── */}
      <div
        className="sticky top-0 z-30"
        style={{
          background: 'var(--topbar)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 max-w-5xl mx-auto">
          <h1 className="pf-h1">References</h1>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ background: 'var(--card)', border: '1.5px solid var(--border)', minWidth: 0, flex: '1 1 180px', minHeight: 44 }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search references…"
                className="flex-1 bg-transparent outline-none text-sm"
                style={{ color: 'var(--text)' }}
              />
              {search && (
                <button onClick={() => setSearch('')}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              )}
            </div>
            <button className="cs-btn flex items-center gap-1.5" onClick={() => setAddOpen(true)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Add Reference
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

      {/* ── GRID ── */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        {!loaded ? (
          <CardSkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-32 gap-3 text-center">
            <div className="w-14 h-14 rounded-lg flex items-center justify-center" style={{ background: 'var(--bg-soft2)' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" strokeWidth="1.5" strokeLinecap="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
              {references.length === 0 ? 'No references yet' : 'No results'}
            </p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              {references.length === 0 ? 'Save images here with notes on how to use them.' : 'Try clearing the filter.'}
            </p>
            {references.length === 0 && (
              <button className="cs-btn mt-1" onClick={() => setAddOpen(true)}>Add first reference</button>
            )}
          </div>
        ) : (
          <Bento>
            {filtered.map((r, i) => (
              <VCard key={r.id} i={i} n={filtered.length} photo={r.imageUrl || FALLBACK[i % FALLBACK.length]} tag={r.category || undefined} onClick={() => router.push(`/references/${r.id}`)}>
                <div className="flex items-start gap-2">
                  <h3 className="flex-1">{r.title || 'Untitled reference'}</h3>
                  <button className="text-xs" style={{ color: 'var(--muted)' }} onClick={e => { e.stopPropagation(); remove(r.id) }} aria-label={`Delete ${r.title}`}>Delete</button>
                </div>
                {r.note && <p className="text-[13px] mt-2" style={{ color: 'var(--text-2)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}>{r.note}</p>}
                <div className="flex items-center justify-between mt-auto pt-3">
                  <span className="text-[11.5px]" style={{ color: 'var(--faint)' }}>{new Date(r.updatedAt ?? r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  {r.tags?.length ? <span className="chip">{r.tags[0]}</span> : <span />}
                </div>
              </VCard>
            ))}
          </Bento>
        )}
      </div>

      {/* ── ADD MODAL ── */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ background: 'rgba(47,65,86,0.5)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget) resetForm() }}
        >
          <div
            className="w-full max-w-lg rounded-lg overflow-hidden"
            style={{
              background: 'var(--bg-soft)',
              border: '1px solid var(--border)',
              boxShadow: '0 24px 64px rgba(47,65,86,0.25)',
            }}
          >
            {/* Modal header */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <h2 className="font-bold text-[15px]" style={{ color: 'var(--text)' }}>Add Reference</h2>
              <button onClick={resetForm} style={{ color: 'var(--muted)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">

              {/* Image upload / URL */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Image</label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                {preview || form.imageUrl ? (
                  <div className="relative rounded-md overflow-hidden" style={{ aspectRatio: '16/9' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview || form.imageUrl} alt="" className="w-full h-full object-cover" />
                    <button
                      className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(47,65,86,0.8)' }}
                      onClick={() => { setPreview(''); setForm(f => ({ ...f, imageUrl: '' })) }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                    {uploading && (
                      <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(47,65,86,0.5)' }}>
                        <span className="text-white text-sm font-semibold">Uploading…</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="flex-1 flex flex-col items-center justify-center gap-2 rounded-md py-6 transition-all"
                      style={{ background: 'var(--card)', border: '1.5px dashed var(--border)' }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeLinecap="round">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <polyline points="21 15 16 10 5 21"/>
                      </svg>
                      <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Upload image</span>
                    </button>
                    <div className="flex-1 flex flex-col gap-1">
                      <label className="text-xs" style={{ color: 'var(--muted)' }}>Or paste URL</label>
                      <input
                        className="cs-input"
                        placeholder="https://…"
                        value={form.imageUrl}
                        onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
                        onBlur={handleUrlBlur}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Title */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Title *</label>
                <input
                  className="cs-input"
                  placeholder="e.g. Cinematic close-up shot"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              {/* Note */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Note — where / how to use it</label>
                <textarea
                  className="cs-input resize-none"
                  rows={3}
                  placeholder="e.g. Use for dramatic product reveal, works best with slow zoom in…"
                  value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                />
              </div>

              {/* Category */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Category</label>
                <input
                  className="cs-input"
                  placeholder="e.g. cinematics, lighting, transitions…"
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  list="cat-suggestions"
                />
                {categories.length > 0 && (
                  <datalist id="cat-suggestions">
                    {categories.map(c => <option key={c} value={c} />)}
                  </datalist>
                )}
              </div>

              {/* Tags */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Tags (comma separated)</label>
                <input
                  className="cs-input"
                  placeholder="e.g. close-up, product, dramatic"
                  value={form.tags}
                  onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-5 py-4" style={{ borderTop: '1px solid var(--border)' }}>
              <button className="cs-btn-outline flex-1 py-2.5 rounded-md text-sm font-semibold" onClick={resetForm}>Cancel</button>
              <button
                className="cs-btn flex-1 py-2.5 rounded-md text-sm"
                onClick={saveReference}
                disabled={!form.title.trim()}
              >
                Save Reference
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
