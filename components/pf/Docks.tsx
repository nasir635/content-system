'use client'
import { useEffect, useState } from 'react'
import { StatusDock } from './StatusDock'
import { TipDock } from './TipDock'

/** Right-edge docks: today's status and today's no-shoot tips. Both open on every visit (wide screens); closed ones become tabs. */
export function Docks() {
  const [statusOpen, setStatusOpen] = useState(false)
  const [tipOpen, setTipOpen] = useState(false)
  const [status, setStatus] = useState<{ done: number; total: number } | null>(null)
  const [tips, setTips] = useState<number | null>(null)
  useEffect(() => { const wide = window.innerWidth >= 1100; setStatusOpen(wide); setTipOpen(wide) }, [])
  return (
    <>
      <div className="sd-col">
        <StatusDock open={statusOpen} setOpen={setStatusOpen} onSummary={setStatus} />
        <TipDock open={tipOpen} setOpen={setTipOpen} onSummary={setTips} />
      </div>
      <div className="sd-tabs">
        {!statusOpen && status && <button className="sd-tab" onClick={() => setStatusOpen(true)} aria-label="Open today's status"><span>Status</span><b>{status.done}/{status.total}</b></button>}
        {!tipOpen && tips !== null && <button className="sd-tab" onClick={() => setTipOpen(true)} aria-label="Open today's tips"><span>Today&apos;s tip</span><b>{tips}</b></button>}
      </div>
    </>
  )
}
