'use client'
import { useParams, useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { PageTop, Empty } from '@/components/pf/ui'
import { PosterCard, PosterGrid } from '@/components/pf/poster'
import { CardSkeletonGrid } from '@/components/Skeleton'

const FALLBACK = ['scripts', 'p1', 'references', 'moodboard', 'p3', 'p6']
const STATUS_LABEL = { draft: 'Draft', ready: 'Ready to shoot', shot: 'Shot ✓' } as const

const previewOf = (content: string) => {
  try {
    const t: string[] = []
    const walk = (n: { type?: string; text?: string; content?: unknown[] }) => { if (n.type === 'text' && n.text) t.push(n.text); (n.content as (typeof n)[] | undefined)?.forEach(walk) }
    JSON.parse(content).content?.forEach(walk)
    return t.join(' ').slice(0, 160)
  } catch { return (content ?? '').slice(0, 160) }
}

/** Opened in its own tab from a Shooting card: the scripts assigned to that card. */
export default function ShootingCardScripts() {
  const { card } = useParams<{ card: string }>()
  const router = useRouter()
  const profileId = useStore(s => s.profileId)
  const { scripts, shoots, loaded } = useStore()
  const p = getProfile(profileId)
  const shoot = shoots.find(x => x.id === card)
  const idx = p?.questions.findIndex(q => q.id === card) ?? -1
  const q = idx >= 0 ? p!.questions[idx] : null
  const label = shoot ? { title: `${shoot.title || 'Category'} · Scripts`, sub: [shoot.details, shoot.location].filter(Boolean).join(' · ') || 'Scripts assigned to this category card' } : q ? { title: `Card ${idx + 1} · Scripts`, sub: q.q } : null
  const mine = scripts.filter(s => s.shootCard === card)

  return (
    <div className="pf-page">
      <PageTop title={label?.title ?? 'Scripts'} sub={label?.sub ?? 'This card was not found for the active profile'} />
      <div className="pf-body wide">
        {!loaded ? <CardSkeletonGrid /> : !label ? (
          <div className="pf-card"><Empty title="Card not found" hint="Open this from the Shooting Requirements page of the profile you are working in." /></div>
        ) : mine.length === 0 ? (
          <div className="pf-card"><Empty title="No scripts on this card yet" hint="Open a script and pick this card in its Shooting card selector." /></div>
        ) : (
          <PosterGrid>
            {mine.map((sc, i) => (
              <PosterCard key={sc.id} photo={sc.coverImage || FALLBACK[i % FALLBACK.length]} title={sc.title || 'Untitled script'} badge={STATUS_LABEL[sc.status]}
                desc={previewOf(sc.content)} tags={[sc.category, new Date(sc.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })].filter(Boolean)}
                action="Open" onAction={() => router.push(`/scripts/${sc.id}`)} />
            ))}
          </PosterGrid>
        )}
      </div>
    </div>
  )
}
