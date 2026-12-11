'use client'
import { img } from '@/lib/cine'
import { useDesign } from '@/lib/design'

export type CardVariant = 'top' | 'full' | 'frame' | 'dark' | 'side' | 'row'
/** Column spans (of 12) and look for each slot; the pattern repeats so any number of cards forms a cluster. */
const PATTERN: { span: number; v: CardVariant; tall?: boolean }[] = [
  { span: 7, v: 'top' }, { span: 5, v: 'full', tall: true },
  { span: 4, v: 'frame' }, { span: 4, v: 'dark' }, { span: 4, v: 'side' },
  { span: 5, v: 'full' }, { span: 7, v: 'row' },
  { span: 12, v: 'top' },
]
export const bentoSlot = (i: number) => PATTERN[i % PATTERN.length]

/** Span for card i of n: the pattern, except the last card stretches to close an unfinished row. */
export function spanFor(i: number, n: number) {
  let row = 0
  for (let k = 0; k <= i; k++) { const sp = bentoSlot(k).span; row = row + sp > 12 ? sp : row + sp; if (row === 12 && k < i) row = 0 }
  const base = bentoSlot(i).span
  return i === n - 1 && row < 12 ? base + (12 - row) : base
}

export function Bento({ children }: { children: React.ReactNode }) { return <div className="bn">{children}</div> }

/** One card in a cluster: photo + glass text, in one of several looks. */
export function VCard({ i, n, photo, tag, children, onClick }: { i: number; n?: number; photo: string; tag?: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  useDesign(s => s.rev)
  const s = bentoSlot(i)
  return (
    <div className={`bc bc-${s.v}${s.tall ? ' tall' : ''}`} style={{ ['--span' as string]: n ? spanFor(i, n) : s.span, ['--img' as string]: `url(${/^(https?:|\/|data:)/.test(photo) ? photo : img(photo)})` }} onClick={onClick}>
      <span className="bc-photo" aria-hidden />
      {tag && <span className="bc-tag">{tag}</span>}
      <div className="bc-body">{children}</div>
    </div>
  )
}
