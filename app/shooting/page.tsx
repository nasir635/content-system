'use client'
import { useStore } from '@/lib/store'
import { getProfile } from '@/lib/profiles'
import { PageTop } from '@/components/pf/ui'

/** Shooting Requirements = the profile's brief cards. Each card holds your answer and opens the scripts assigned to it. */
export default function ShootingPage() {
  const profileId = useStore(s => s.profileId)
  const p = getProfile(profileId)!
  const { shootBrief, scripts } = useStore()
  const patch = useStore(s => s.patch)
  const answered = p.questions.filter(q => shootBrief[q.id]?.trim()).length

  return (
    <div className="pf-page">
      <PageTop title="Shooting Requirements" sub={`What ${p.name} needs on camera · ${answered}/${p.questions.length} cards answered`} />
      <div className="pf-body wide">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {p.questions.map((q, i) => {
            const count = scripts.filter(s => s.shootCard === q.id).length
            return (
              <div key={q.id} className="rounded-lg p-3" style={{ background: 'var(--pf-light)', border: '1px solid var(--border)' }}>
                <p className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--pf-primary)' }}>CARD {i + 1}</p>
                <p className="text-[13px] font-bold mt-1" style={{ color: 'var(--pf-dark)' }}>{q.q}</p>
                <textarea className="cs-input mt-2" rows={3} placeholder={q.hint} value={shootBrief[q.id] ?? ''}
                  onChange={e => patch(d => ({ shootBrief: { ...d.shootBrief, [q.id]: e.target.value } }))} />
                <a className="cs-btn-outline mt-2 inline-block" href={`/shooting/${q.id}`} target="_blank" rel="noopener noreferrer">
                  Open scripts ({count}) ↗
                </a>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
