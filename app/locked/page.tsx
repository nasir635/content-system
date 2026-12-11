'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PRICES, LIMITS } from '@/lib/plans'

const NAMES: Record<string, string> = {
  '/posting': 'Posting Calendar', '/shooting': 'Shooting Requirements', '/today': 'Today', '/inspirations': 'Inspirations', '/scripts': 'Scripts',
  '/references': 'References', '/moodboard': 'Moodboard', '/before-post': 'Before Posting + video analyser', '/after-post': 'After Posting analysis',
  '/connections': 'Connections', '/categories': 'Content Categories', '/planner': 'Category Planner', '/settings': 'Settings', '/overview': 'Workspace Overview',
}

export default function Locked() {
  const [feature, setFeature] = useState('This feature')
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get('f') ?? ''
    const key = Object.keys(NAMES).find(k => f === k || f.startsWith(k + '/'))
    if (key) setFeature(NAMES[key])
  }, [])
  return (
    <div className="pf-page">
      <div className="pf-body">
        <div className="pf-card max-w-2xl mx-auto text-center py-12 mt-10">
          <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center text-xl text-white" style={{ background: 'var(--pf-dominant)' }}>🔒</div>
          <h2 className="mt-5" style={{ fontFamily: 'var(--font-display)', fontSize: 30 }}>{feature} is for members</h2>
          <p className="text-sm mt-3 max-w-md mx-auto" style={{ color: 'var(--text-2)' }}>
            The guest demo shows the strategy dashboard, goals calendar, daily research and the first checklist with sample data.
            Members get everything — saved to the cloud, for their own profiles.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 max-w-md mx-auto mt-6 text-left">
            <div className="p-3 rounded-md" style={{ border: '1px solid var(--border)' }}><b>Standard</b> · ${PRICES.standard}/mo<br /><span className="text-xs" style={{ color: 'var(--muted)' }}>up to {LIMITS.standard} profiles</span></div>
            <div className="p-3 rounded-md" style={{ border: '1px solid var(--border)' }}><b>Premium</b> · ${PRICES.premium}/mo<br /><span className="text-xs" style={{ color: 'var(--muted)' }}>up to {LIMITS.premium} profiles</span></div>
          </div>
          <div className="flex items-center justify-center gap-3 mt-7">
            <Link href="/login?tab=signup" className="cs-btn">Sign up</Link>
            <Link href="/login" className="cs-btn-outline">Log in</Link>
            <Link href="/strategy" className="text-sm underline underline-offset-2" style={{ color: 'var(--muted)' }}>Back to demo</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
