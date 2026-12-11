'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { PROFILES, type ProfileDef } from '@/lib/profiles'
import { useStore } from '@/lib/store'
import { fmtNum } from '@/lib/dates'

function isDark(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (r * 299 + g * 587 + b * 114) / 1000 < 150
}

interface Peek { scripts: number; followers?: number }
function peek(id: string): Peek | null {
  try {
    const raw = localStorage.getItem(`content-system-store:${id}`)
    if (!raw) return null
    const d = JSON.parse(raw)
    const igs = (d.metrics ?? []).filter((m: { platform: string; followers?: number }) => m.followers != null)
    return { scripts: d.scripts?.length ?? 0, followers: igs.length ? igs[igs.length - 1].followers : undefined }
  } catch { return null }
}

function Card({ p, i, stats, onPick }: { p: ProfileDef; i: number; stats: Peek | null; onPick: () => void }) {
  const c = p.palette
  // Card surface = the profile's dominant colour; if that is a light cotton, use its dark neutral.
  const bg = isDark(c.dominant) || c.dominant !== c.light ? c.dominant : c.dark
  const fg = isDark(bg) ? '#fff' : c.dark
  const sub = isDark(bg) ? 'rgba(255,255,255,.72)' : 'rgba(0,0,0,.6)'
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
      whileHover={{ y: -4 }} onClick={onPick}
      className="text-left rounded-2xl overflow-hidden flex flex-col"
      style={{ background: bg, color: fg, boxShadow: '0 10px 30px rgba(0,0,0,.18)', minHeight: 210 }}>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[.18em]" style={{ color: sub }}>PROFILE {String(i + 1).padStart(2, '0')}</span>
          <span className="text-lg" style={{ color: sub }}>↗</span>
        </div>
        <h2 className="text-[30px] font-bold tracking-tight mt-4 leading-none" style={{ fontFamily: p.font }}>{p.name}</h2>
        <p className="text-xs mt-0.5 font-medium" style={{ color: sub }}>{p.handle ? `@${p.handle}` : 'handle not set yet'}</p>
        <p className="text-[13px] mt-3 leading-snug" style={{ color: sub }}>{p.tagline}</p>
        <div className="mt-auto pt-4 flex items-center gap-4 text-[11px] font-semibold" style={{ color: sub }}>
          {stats ? <><span>{stats.scripts} scripts</span>{stats.followers != null && <span>{fmtNum(stats.followers)} followers</span>}</> : <span>New workspace</span>}
        </div>
      </div>
      {/* 60 / 30 / 10 palette strip */}
      <div className="flex h-2.5">
        <span style={{ flex: 6, background: c.dominant, borderTop: '1px solid rgba(255,255,255,.2)' }} />
        <span style={{ flex: 1.5, background: c.light }} />
        <span style={{ flex: 1.5, background: c.dark }} />
        <span style={{ flex: 0.6, background: c.accent1 }} />
        <span style={{ flex: 0.6, background: c.accent2 }} />
      </div>
    </motion.button>
  )
}

export default function ProfilePicker() {
  const router = useRouter()
  const switchProfile = useStore(s => s.switchProfile)
  const [stats, setStats] = useState<Record<string, Peek | null>>({})

  useEffect(() => {
    setStats(Object.fromEntries(PROFILES.map(p => [p.id, peek(p.id)])))
  }, [])

  function pick(id: string) {
    switchProfile(id)
    router.push('/strategy')
  }

  return (
    <div className="min-h-screen" style={{ background: '#0F0F10' }}>
      <div className="max-w-6xl mx-auto px-6 py-14">
        <p className="text-[11px] font-bold tracking-[.25em]" style={{ color: 'rgba(255,255,255,.45)' }}>CONTENT OS</p>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-3 text-white">Choose a profile</h1>
        <p className="mt-3 text-sm max-w-xl" style={{ color: 'rgba(255,255,255,.55)' }}>
          One umbrella, nine complete workspaces. Each profile has its own strategy dashboard, calendars,
          scripts, research, moodboard and platform data — nothing is shared between them.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {PROFILES.map((p, i) => <Card key={p.id} p={p} i={i} stats={stats[p.id] ?? null} onPick={() => pick(p.id)} />)}
        </div>
      </div>
    </div>
  )
}
