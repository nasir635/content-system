'use client'
import { useEffect } from 'react'

// One passive listener: surfaces under the cursor get --mx/--my so their soft highlight follows the pointer.
// No layout shift, no listener per card, disabled for touch and reduced-motion.
export function PointerFx() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return
    const SEL = '.pf-card, .glass-card, .glossy-card, .stat-card, .pf-kpi, .pf-day, .fx'
    let raf = 0
    const onMove = (e: PointerEvent) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const el = (e.target as Element | null)?.closest?.(SEL) as HTMLElement | null
        if (!el) return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => { document.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf) }
  }, [])
  return null
}
