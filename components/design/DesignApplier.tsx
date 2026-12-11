'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useDesign, buildCss, sanitize } from '@/lib/design'

/** Loads the saved design and applies it to the whole site (everyone sees it). */
export function DesignApplier() {
  const path = usePathname()
  const design = useDesign(s => s.design)
  const rev = useDesign(s => s.rev)
  useEffect(() => { useDesign.getState().load() }, [])
  useEffect(() => { document.documentElement.dataset.route = path }, [path])
  // live preview from the Design Studio (same-origin iframe)
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === 'design-preview') useDesign.getState().set(sanitize(e.data.design), false) }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])

  // text edits: set after render and re-apply a few times while the page settles
  useEffect(() => {
    const apply = () => {
      for (const t of design.texts) {
        if (t.route !== '*' && t.route !== path) continue
        try { const el = document.querySelector(t.sel); if (el && el.textContent !== t.text && !el.closest('[data-design-ui]')) el.textContent = t.text } catch { /* bad selector */ }
      }
    }
    apply()
    const ids = [200, 700, 1600].map(ms => setTimeout(apply, ms))
    return () => ids.forEach(clearTimeout)
  }, [design.texts, path, rev])

  return <style id="design-css" dangerouslySetInnerHTML={{ __html: buildCss(design) }} />
}
