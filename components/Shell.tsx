'use client'
import { useDesign } from '@/lib/design'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { ThemeApplier } from './pf/ThemeApplier'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'
import { getProfile } from '@/lib/profiles'
import { routeImg } from '@/lib/cine'
import { Docks } from './pf/Docks'
import { PaletteSync } from './pf/PaletteSync'

// Standalone screens (landing, login, picker, account, admin) have their own chrome.
const BARE = ['/', '/login', '/profiles', '/account', '/demo']
const isBare = (p: string) => BARE.includes(p) || p === '/admin' || p.startsWith('/admin/')

// Full app chrome (sidebar + offset main) for profile routes.
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  useDesign(s => s.rev)
  const router = useRouter()
  const profileId = useStore(s => s.profileId)
  const loaded = useStore(s => s.loaded)
  const { loaded: sessionReady, role, active } = useSession()
  const bare = isBare(pathname)
  const [nav, setNav] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { try { setCollapsed(localStorage.getItem('cos-side-collapsed') === '1') } catch {} }, [])
  useEffect(() => {
    document.documentElement.dataset.side = collapsed && !bare ? 'collapsed' : 'open'
    try { localStorage.setItem('cos-side-collapsed', collapsed ? '1' : '0') } catch {}
  }, [collapsed, bare])
  const profileName = getProfile(profileId)?.name ?? 'Content OS'

  useEffect(() => { setNav(false) }, [pathname])
  useEffect(() => {
    if (!nav) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setNav(false) }
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [nav])

  useEffect(() => {
    if (bare || !sessionReady) return
    if (role === 'none') { router.replace(`/login?from=${encodeURIComponent(pathname)}`); return }
    if (role === 'user' && !active) { router.replace('/account'); return }
    if (loaded && !profileId) router.replace(role === 'guest' ? '/demo' : '/profiles')
  }, [bare, sessionReady, role, active, loaded, profileId, pathname, router])

  return (
    <>
      <ThemeApplier off={bare} />
      {bare ? children : (
        <>
          <header className="app-mobilebar">
            <button onClick={() => setNav(true)} aria-label="Open navigation" aria-expanded={nav} className="app-iconbtn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <span className="font-semibold truncate">{profileName}</span>
          </header>
          {nav && <div className="app-backdrop" onClick={() => setNav(false)} aria-hidden />}
          <Sidebar open={nav} onClose={() => setNav(false)} />
          <button className="side-toggle" onClick={() => setCollapsed(v => !v)} aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'} aria-expanded={!collapsed}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <main className="app-main" style={{ background: 'var(--bg)', ['--img' as string]: `url(${routeImg(pathname)})` }}>
            {role === 'guest' && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 sm:px-6 py-2 text-[13px]" style={{ background: 'var(--pf-dark, #222)', color: 'var(--side-fg, #fff)' }}>
                <b>Guest demo</b>
                <span style={{ opacity: .75 }}>Sample data, a few features, nothing is saved.</span>
                <Link href="/login?tab=signup" className="ml-auto font-bold underline underline-offset-2">Get the full system →</Link>
              </div>
            )}
            {profileId ? children : null}
          </main>
          {profileId && <Docks />}
          {profileId && <PaletteSync />}
        </>
      )}
    </>
  )
}
