'use client'
import { Bento, VCard } from '@/components/pf/bento'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '@/lib/store'
import { toast } from '@/lib/toast'
import { CATEGORY_COLORS } from '@/lib/types'
import type { Category } from '@/lib/types'
import { v4 as uuid } from 'uuid'

const FALLBACK = ['categories', 'p2', 'p4', 'p7', 'p9', 'p1', 'moodboard']

function CategoryModal({ initial, onSave, onClose }: {
  initial?: Category; onSave: (c: Omit<Category, 'id' | 'createdAt'>) => void; onClose: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [rules, setRules] = useState(initial?.rules ?? '')
  const [shotTypes, setShotTypes] = useState(initial?.shotTypes ?? '')
  const [color, setColor] = useState(initial?.color ?? CATEGORY_COLORS[0])

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(47,65,86,0.45)', backdropFilter: 'blur(6px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ y: 28, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 28, opacity: 0, scale: 0.98 }}
        transition={{ type: 'spring', damping: 30, stiffness: 340 }}
        className="w-full max-w-lg rounded-lg overflow-hidden flex flex-col"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-3)', maxHeight: '90vh' }}
      >
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--bg-soft2)' }}>
          <h2 className="font-bold text-[15px]" style={{ color: 'var(--text)' }}>{initial ? 'Edit Category' : 'New Category'}</h2>
          <button onClick={onClose} style={{ color: 'var(--muted)' }} className="transition-colors hover:text-[var(--text)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Faasle BTS" className="cs-input" autoFocus />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Color</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className="rounded-full transition-transform"
                  style={{ width: 26, height: 26, background: c, transform: color === c ? 'scale(1.15)' : 'scale(1)', boxShadow: color === c ? `0 0 0 3px #FFF, 0 0 0 5px ${c}` : 'none' }}
                  aria-label={c} />
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="What kind of content is this?" className="cs-input" />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Rules</label>
            <textarea value={rules} onChange={e => setRules(e.target.value)} rows={4} placeholder="Tone, pacing, length, do's and don'ts for this category…" className="cs-input resize-none" />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted)' }}>Shot Types</label>
            <textarea value={shotTypes} onChange={e => setShotTypes(e.target.value)} rows={3} placeholder="Which shots to use — e.g. slow push-ins, handheld B-roll, talking head…" className="cs-input resize-none" />
          </div>
        </div>

        <div className="flex gap-3 px-5 py-4 flex-shrink-0" style={{ borderTop: '1px solid var(--bg-soft2)' }}>
          <button className="cs-btn-outline flex-1 py-2.5 rounded-md text-sm font-semibold" onClick={onClose}>Cancel</button>
          <button className="cs-btn flex-1 py-2.5 rounded-md text-sm" disabled={!name.trim()}
            onClick={() => onSave({ name: name.trim(), description, rules, shotTypes, color })}>
            {initial ? 'Save changes' : 'Create category'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}


export default function CategoriesPage() {
  const { categories, scripts, addCategory, updateCategory, deleteCategory } = useStore()
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  const countFor = (name: string) => scripts.filter(s => s.category === name).length

  function openNew() { setEditing(null); setModalOpen(true) }
  function openEdit(c: Category) { setEditing(c); setModalOpen(true) }

  function handleSave(data: Omit<Category, 'id' | 'createdAt'>) {
    if (editing) {
      updateCategory(editing.id, { ...data, updatedAt: new Date().toISOString() })
      toast('Category updated')
    } else {
      addCategory({ ...data, id: uuid(), createdAt: new Date().toISOString() })
      toast('Category created')
    }
    setModalOpen(false); setEditing(null)
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-soft)' }}>
      <div className="sticky top-0 z-30" style={{ background: 'var(--topbar)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 max-w-5xl mx-auto">
          <div>
            <h1 className="pf-h1">Content Categories</h1>
            <p className="pf-sub">Define each content type, its rules, and the shots to use</p>
          </div>
          <button className="cs-btn flex items-center gap-1.5 whitespace-nowrap" onClick={openNew}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Category
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {categories.length === 0 ? (
          <div className="flex flex-col items-center py-32 gap-3 text-center">
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>No categories yet</p>
            <button className="cs-btn mt-1" onClick={openNew}>Create first category</button>
          </div>
        ) : (
          <Bento>
            {categories.map((c, idx) => (
              <VCard key={c.id} i={idx} n={categories.length} photo={FALLBACK[idx % FALLBACK.length]} tag={`${countFor(c.name)} ${countFor(c.name) === 1 ? 'script' : 'scripts'}`}
                onClick={() => router.push(`/scripts?category=${encodeURIComponent(c.name)}`)}>
                <div className="flex items-start gap-2">
                  <h3 className="flex-1"><span className="inline-block rounded-full mr-2 align-middle" style={{ width: 10, height: 10, background: c.color }} />{c.name}</h3>
                  <button className="text-xs" style={{ color: 'var(--muted)' }} onClick={e => { e.stopPropagation(); openEdit(c) }}>Edit</button>
                  <button className="text-xs" style={{ color: 'var(--muted)' }} onClick={e => { e.stopPropagation(); if (confirm(`Delete "${c.name}"? Scripts keep their tag; planner entries for it are removed.`)) { deleteCategory(c.id); toast('Category deleted') } }}>Delete</button>
                </div>
                {c.description && <p className="text-[12.5px] mt-1" style={{ color: 'var(--muted)' }}>{c.description}</p>}
                <p className="text-[13px] mt-2" style={{ color: 'var(--text-2)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}><b>Rules · </b>{c.rules || 'No rules set yet'}</p>
                <p className="text-[13px] mt-1" style={{ color: 'var(--text-2)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}><b>Shots · </b>{c.shotTypes || 'No shot types set yet'}</p>
              </VCard>
            ))}
          </Bento>
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <CategoryModal initial={editing ?? undefined} onSave={handleSave} onClose={() => { setModalOpen(false); setEditing(null) }} />
        )}
      </AnimatePresence>
    </div>
  )
}
