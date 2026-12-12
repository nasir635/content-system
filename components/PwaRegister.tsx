'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Share, X } from 'lucide-react'

type BIP = Event & { prompt: () => Promise<void> }
const KEY = 'cos-install-dismissed'

// Registers the service worker and offers "install" once, only inside the app (never on the landing page).
export function PwaRegister() {
  const path = usePathname()
  const [evt, setEvt] = useState<BIP | null>(null)
  const [ios, setIos] = useState(false)
  const [hide, setHide] = useState(true)

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {})
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone
    let dismissed = false
    try { dismissed = localStorage.getItem(KEY) === '1' } catch {}
    if (standalone || dismissed) return
    const ua = navigator.userAgent
    const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document)
    setIos(isIos); setHide(false)
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])

  const inApp = !['/', '/login', '/demo'].includes(path)
  if (hide || !inApp || (!ios && !evt)) return null
  const close = () => { setHide(true); try { localStorage.setItem(KEY, '1') } catch {} }
  return (
    <div className="pwa-hint" role="dialog" aria-label="Install Content OS">
      <div>
        <b>Install Content OS</b>
        {ios
          ? <p>Tap <Share size={14} style={{ verticalAlign: '-2px' }} /> then “Add to Home Screen” to use it like an app.</p>
          : <p>Add it to your device for a full-screen, app-like experience.</p>}
      </div>
      {!ios && evt && <button onClick={async () => { await evt.prompt(); close() }}>Install</button>}
      <button className="pwa-x" aria-label="Dismiss" onClick={close}><X size={16} /></button>
      <style>{`
        .pwa-hint{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:80;max-width:420px;margin:0 auto;display:flex;gap:12px;align-items:center;
          padding:12px 14px;border-radius:20px;background:rgba(255,255,255,.55);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.7);box-shadow:0 8px 30px rgba(31,51,64,.18);color:#1f3340;font-size:13px}
        .pwa-hint p{margin:2px 0 0;opacity:.75;line-height:1.35}
        .pwa-hint button{border:0;border-radius:999px;background:#2F4156;color:#fff;padding:8px 14px;font-size:13px;cursor:pointer;white-space:nowrap}
        .pwa-hint .pwa-x{background:transparent;color:#1f3340;padding:6px;margin-left:auto}
      `}</style>
    </div>
  )
}
