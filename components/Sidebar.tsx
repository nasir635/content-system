'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { useSession, signOut } from '@/lib/session'

// Pages a guest may open; everything else shows a lock.
const GUEST_OK = ['/strategy', '/calendar', '/research', '/before-script']
const IcoLock = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>
)

const IcoDashboard = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
  </svg>
)
const IcoBulb = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18h6"/><path d="M10 22h4"/>
    <path d="M12 2a7 7 0 015 11.95V17a1 1 0 01-1 1H8a1 1 0 01-1-1v-3.05A7 7 0 0112 2z"/>
  </svg>
)
const IcoScript = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
)
const IcoRef = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
)
const IcoSettings = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
  </svg>
)
const IcoTags = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H4a1 1 0 00-1 1v5l8.29 8.29a1 1 0 001.42 0l4.58-4.58a1 1 0 000-1.42L9 5z"/>
    <line x1="6.5" y1="8.5" x2="6.51" y2="8.5"/>
  </svg>
)
const IcoCalendar = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
)
const IcoToday = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>
  </svg>
)

const IcoChart = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></svg>
)
const IcoSearch = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
)
const IcoCam = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
)
const IcoSend = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
)
const IcoCheck = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
)
const IcoPalette = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 000 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0022 10.8C22 5.9 17.5 2 12 2z"/></svg>
)
const IcoPlug = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 01-12 0V8zM12 18v4"/></svg>
)

const NAV_GROUPS = [
  {
    label: 'STRATEGY',
    items: [
      { href: '/strategy',      label: 'Strategy Dashboard', Icon: IcoChart  },
      { href: '/research',      label: 'Daily Research',     Icon: IcoSearch },
      { href: '/overview',      label: 'Workspace Overview', Icon: IcoDashboard },
    ],
  },
  {
    label: 'PLAN',
    items: [
      { href: '/calendar',      label: 'Goals Calendar',     Icon: IcoCalendar },
      { href: '/shooting',      label: 'Shooting Requirements', Icon: IcoCam },
      { href: '/posting',       label: 'Posting Calendar',   Icon: IcoSend },
      { href: '/today',         label: 'Today',              Icon: IcoToday      },
    ],
  },
  {
    label: 'CREATE',
    items: [
      { href: '/inspirations',  label: 'Inspirations',       Icon: IcoBulb     },
      { href: '/scripts',       label: 'Scripts',            Icon: IcoScript   },
      { href: '/references',    label: 'References',         Icon: IcoRef      },
      { href: '/moodboard',     label: 'Moodboard',          Icon: IcoPalette  },
    ],
  },
  {
    label: 'CHECKS',
    items: [
      { href: '/before-script', label: 'Before Writing',     Icon: IcoCheck },
      { href: '/before-post',   label: 'Before Posting',     Icon: IcoCheck },
      { href: '/after-post',    label: 'After Posting',      Icon: IcoChart },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { href: '/categories',    label: 'Content Categories', Icon: IcoTags     },
      { href: '/planner',       label: 'Category Planner',   Icon: IcoCalendar },
      { href: '/connections',   label: 'Connections',        Icon: IcoPlug     },
      { href: '/settings',      label: 'Settings',           Icon: IcoSettings },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const portalName = useStore(s => s.settings.portalName) || 'Content OS'
  const profile = getProfile(useStore(s => s.profileId))
  const { role, email } = useSession()
  const guest = role === 'guest'

  return (
    <aside
      className="fixed top-0 left-0 h-full flex flex-col z-40"
      style={{
        width: 220,
        background: 'var(--side-bg)',
        borderRight: '1px solid var(--side-line)',
      }}
    >
      {/* Profile header */}
      <div className="px-4 py-4" style={{ borderBottom: '1px solid var(--side-line)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-sm"
            style={{ background: profile?.palette.dominant === profile?.palette.light ? profile?.palette.accent2 : profile?.palette.dominant ?? 'var(--text)', color: '#fff', fontFamily: 'var(--font-display)', fontSize: 17 }}>
            {(profile?.name ?? portalName).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] tracking-tight truncate" style={{ color: 'var(--side-fg)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{profile?.name ?? portalName}</p>
            <p className="text-[10px] truncate" style={{ color: 'var(--side-muted)' }}>{profile?.handle ? `@${profile.handle}` : portalName}</p>
          </div>
        </div>
        {profile && (
          <div className="flex h-1.5 rounded-full overflow-hidden mt-3" title="60 / 30 / 10 palette">
            <span style={{ flex: 6, background: profile.palette.dominant, borderRight: '1px solid rgba(0,0,0,.06)' }} />
            <span style={{ flex: 1.5, background: profile.palette.light }} />
            <span style={{ flex: 1.5, background: profile.palette.dark }} />
            <span style={{ flex: 0.5, background: profile.palette.accent1 }} />
            <span style={{ flex: 0.5, background: profile.palette.accent2 }} />
          </div>
        )}
        {guest ? (
          <Link href="/login?tab=signup" className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold py-1.5 rounded-md"
            style={{ background: 'var(--pf-dominant, var(--primary))', color: '#fff' }}>
            Create an account
          </Link>
        ) : (
          <Link href="/profiles" className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold py-1.5 rounded-md transition-colors"
            style={{ border: '1px solid var(--side-line)', color: 'var(--side-fg)' }}>
            ⇄ Switch profile
          </Link>
        )}
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" style={{ scrollbarWidth: 'none' }}>
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="px-2 mb-2 text-[9px] font-bold tracking-widest" style={{ color: 'var(--side-muted)' }}>
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ href, label, Icon }) => {
                const active = pathname.startsWith(href)
                const locked = guest && !GUEST_OK.includes(href)
                return (
                  <Link
                    key={href}
                    href={locked ? `/locked?f=${encodeURIComponent(href)}` : href}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors"
                    style={{
                      background: active ? 'var(--pf-dominant, var(--primary))' : 'transparent',
                      color: active ? '#fff' : 'var(--side-fg)',
                      opacity: locked ? 0.5 : 1,
                      fontWeight: active ? 600 : 500,
                      fontSize: 13,
                    }}
                  >
                    <Icon />
                    <span className="flex-1">{label}</span>
                    {locked && <IcoLock />}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 space-y-1.5" style={{ borderTop: '1px solid var(--side-line)' }}>
        <p className="text-[10px] font-medium truncate" style={{ color: 'var(--side-muted)' }}>
          {guest ? 'Guest · sample data' : role === 'owner' ? 'Owner' : email}
        </p>
        <div className="flex items-center gap-3 text-[11px] font-semibold" style={{ color: 'var(--side-fg)' }}>
          {role === 'owner' && <Link href="/admin" className="underline underline-offset-2">Admin</Link>}
          {role === 'user' && <Link href="/account" className="underline underline-offset-2">Account</Link>}
          {guest && <Link href="/" className="underline underline-offset-2">Home</Link>}
          <button onClick={signOut} className="underline underline-offset-2">{guest ? 'Exit demo' : 'Sign out'}</button>
        </div>
      </div>
    </aside>
  )
}
