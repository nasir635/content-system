export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const ymd = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export const todayKey = () => { const d = new Date(); return ymd(d.getFullYear(), d.getMonth(), d.getDate()) }
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
export const addDays = (key: string, n: number) => { const [y, m, d] = key.split('-').map(Number); const t = new Date(y, m - 1, d + n); return ymd(t.getFullYear(), t.getMonth(), t.getDate()) }
export const fmtNum = (n?: number | null) => {
  if (n === undefined || n === null || Number.isNaN(n)) return '—'
  const a = Math.abs(n)
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M'
  if (a >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'
  return n.toLocaleString()
}
export const pct = (n?: number | null, digits = 1) => (n === undefined || n === null || !isFinite(n) ? '—' : `${n.toFixed(digits)}%`)
