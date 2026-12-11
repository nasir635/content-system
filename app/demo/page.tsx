'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { startGuest } from '@/lib/session'

// Entry point for the guest demo: marks this browser as a guest and opens the sample dashboard.
export default function Demo() {
  const router = useRouter()
  useEffect(() => {
    startGuest()
    window.location.replace('/strategy')
  }, [router])
  return <div className="min-h-screen flex items-center justify-center text-sm" style={{ color: '#888' }}>Opening the demo…</div>
}
