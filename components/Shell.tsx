'use client'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { ThemeApplier } from './pf/ThemeApplier'
import { useStore } from '@/lib/store'

// Full app chrome (sidebar + offset main) for profile routes; bare canvas for
// standalone screens (login gate, profile picker landing).
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const profileId = useStore(s => s.profileId)
  const loaded = useStore(s => s.loaded)
  const bare = pathname === '/login' || pathname === '/'

  // Every workspace route belongs to a profile — no profile chosen yet means go pick one.
  useEffect(() => {
    if (!bare && loaded && !profileId) router.replace('/')
  }, [bare, loaded, profileId, router])

  return (
    <>
      <ThemeApplier />
      {bare ? children : (
        <>
          <Sidebar />
          <main className="ml-[240px] min-h-screen" style={{ background: 'var(--bg)' }}>{profileId ? children : null}</main>
        </>
      )}
    </>
  )
}
