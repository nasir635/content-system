'use client'
import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function PageTop({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="pf-top">
      <div className="min-w-0">
        <h1 className="pf-h1 truncate">{title}</h1>
        {sub && <p className="pf-sub truncate">{sub}</p>}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">{children}</div>
    </div>
  )
}

export function Modal({ open, onClose, title, children, width = 480 }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; width?: number
}) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(20,20,20,0.45)', backdropFilter: 'blur(5px)' }}
          onClick={e => { if (e.target === e.currentTarget) onClose() }}>
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            className="w-full rounded-xl overflow-hidden flex flex-col"
            style={{ maxWidth: width, background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 24px 64px rgba(0,0,0,.25)', maxHeight: '90vh' }}>
            <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
              <h2 className="font-bold text-[15px]" style={{ color: 'var(--text)' }}>{title}</h2>
              <button onClick={onClose} aria-label="Close" style={{ color: 'var(--muted)', fontSize: 20, lineHeight: 1 }}>×</button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="pf-label block mb-1.5">{label}</span>
      {children}
    </label>
  )
}

export function Empty({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-10">
      <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{title}</p>
      {hint && <p className="text-xs max-w-sm" style={{ color: 'var(--muted)' }}>{hint}</p>}
      {children}
    </div>
  )
}

export const num = (v: string): number | undefined => {
  const n = parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) ? n : undefined
}
