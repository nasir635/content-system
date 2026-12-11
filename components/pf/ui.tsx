'use client'
import { useDesign } from '@/lib/design'
import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { routeImg } from '@/lib/cine'

export function PageTop({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  const path = usePathname()
  useDesign(s => s.rev)
  return (
    <div className="pf-top" style={{ ['--img' as string]: `url(${routeImg(path)})` }}>
      <div className="min-w-0">
        <h1 className="pf-h1 truncate" title={title}>{title}</h1>
        {sub && <p className="pf-sub">{sub}</p>}
      </div>
      <div className="flex items-center gap-2 sm:flex-shrink-0">{children}</div>
    </div>
  )
}

export function Modal({ open, onClose, title, children, width = 480 }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; width?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const t = setTimeout(() => { if (box.current && !box.current.contains(document.activeElement)) box.current.focus() }, 30)
    return () => { clearTimeout(t); opener?.focus?.() }
  }, [open])
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => !x.hasAttribute('disabled') && x.offsetParent !== null)
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(32,33,31,0.4)' }}
          onClick={e => { if (e.target === e.currentTarget) onClose() }}>
          <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            className="w-full rounded-[16px] overflow-hidden flex flex-col" role="dialog" aria-modal="true" aria-label={title} ref={box} tabIndex={-1}
            style={{ maxWidth: width, background: 'var(--card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-3)', maxHeight: '90vh' }}>
            <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
              <h2 className="font-semibold text-[17px]" style={{ color: 'var(--text)' }}>{title}</h2>
              <button onClick={onClose} aria-label="Close" className="app-iconbtn" style={{ color: 'var(--text-2)', fontSize: 22, lineHeight: 1 }}>×</button>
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
      <p className="text-[16px] font-semibold" style={{ color: 'var(--text)' }}>{title}</p>
      {hint && <p className="text-[14px] max-w-md leading-[1.55]" style={{ color: 'var(--text-2)' }}>{hint}</p>}
      {children}
    </div>
  )
}

export const num = (v: string): number | undefined => {
  const n = parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) ? n : undefined
}
