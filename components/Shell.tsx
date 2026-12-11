'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { ThemeApplier } from './pf/ThemeApplier'
import { useStore } from '@/lib/store'
import { useSession } from '@/lib/session'

// Standalone screens (landing, login, picker, account, admin) have their own chrome.
const BARE = ['/', '/login', '/profiles', '/account', '/demo']
const isBare = (p: string) => BARE.includes(p) || p === '/admin' || p.startsWith('/admin/')

// Full app chrome (sidebar + offset main) for profile routes.
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const profileId = useStore(s => s.profileId)
  const loaded = useStore(s => s.loaded)
  const { loaded: sessionReady, role, active } = useSession()
  const bare = isBare(pathname)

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
          <Sidebar />
          <main className="ml-[240px] min-h-screen" style={{ background: 'var(--bg)' }}>
            {role === 'guest' && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-2 text-[12px]" style={{ background: 'var(--pf-dark, #222)', color: 'var(--side-fg, #fff)' }}>
                <b className="tracking-wide">GUEST DEMO</b>
                <span style={{ opacity: .75 }}>Sample data, a few features, nothing is saved.</span>
                <Link href="/login?tab=signup" className="ml-auto font-bold underline underline-offset-2">Get the full system →</Link>
              </div>
            )}
            {profileId ? children : null}
          </main>
        </>
      )}
    </>
  )
}
