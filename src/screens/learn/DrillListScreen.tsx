import { useNavigate, useParams } from 'react-router-dom'
import { Check, Play, ClipboardList, Minus, X } from 'lucide-react'
import { Screen, AppBar, Pressable, EmptyState } from '@/components/ui'
import { getSubject } from '@/content/subjects'
import { getPack, topicName } from '@/content/packs'
import { useDrills } from '@/store/drills'
import { drillProgress, nextUndoneDrill, type DrillRating } from '@/lib/drills'
import type { DrillTask } from '@/content/schema'
import { accentStyle } from '@/lib/color'
import { cn } from '@/lib/cn'

function RatingIcon({ rating }: { rating: DrillRating }) {
  if (rating === 'richtig')
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
    )
  if (rating === 'teilweise')
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
        <Minus className="h-4 w-4" strokeWidth={3} />
      </span>
    )
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/15 text-rose-500">
      <X className="h-4 w-4" strokeWidth={3} />
    </span>
  )
}

export function DrillListScreen() {
  const { subject = '' } = useParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const pack = getPack(subject)
  const status = useDrills((s) => s.status)

  const drills = pack?.drills ?? []
  const { done, total } = drillProgress(drills, status)
  const next = nextUndoneDrill(drills, status)

  // nach Themenblock gruppieren (Reihenfolge des ersten Auftretens)
  const groups: { topic: string; items: DrillTask[] }[] = []
  for (const d of drills) {
    const g = groups.find((x) => x.topic === d.topic)
    if (g) g.items.push(d)
    else groups.push({ topic: d.topic, items: [d] })
  }

  return (
    <div style={meta ? accentStyle(meta.accent) : undefined} className="min-h-dvh">
      <Screen>
        <AppBar
          title="Aufgaben-Training"
          subtitle={meta ? `${meta.emoji} ${meta.name}` : undefined}
          onBack={() => navigate(`/lernen/${subject}`)}
        />

        {drills.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title="Keine Übungsaufgaben"
            hint="Für dieses Fach gibt es (noch) keine Übungsaufgaben."
          />
        ) : (
          <>
            {/* Fortschritt */}
            <div className="mb-5 rounded-3xl border border-border bg-surface p-4 shadow-soft">
              <div className="flex items-baseline justify-between">
                <p className="text-[15px] font-semibold">
                  {done} von {total} gemacht
                </p>
                <p className="text-[13px] tabular-nums text-muted">{Math.round((done / total) * 100)} %</p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(done / total) * 100}%` }} />
              </div>
              {next && (
                <Pressable
                  onClick={() => navigate(`/lernen/${subject}/training/${encodeURIComponent(next.id)}`)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3 font-semibold text-white"
                >
                  <Play className="h-4 w-4" fill="currentColor" />
                  {done === 0 ? 'Erste Aufgabe starten' : 'Nächste Aufgabe'}
                </Pressable>
              )}
            </div>

            {groups.map((g) => (
              <section key={g.topic} className="mb-5">
                <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
                  {pack ? topicName(pack, g.topic) : g.topic}
                </p>
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                  {g.items.map((d) => {
                    const st = status[d.id]
                    return (
                      <Pressable
                        key={d.id}
                        onClick={() => navigate(`/lernen/${subject}/training/${encodeURIComponent(d.id)}`)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left"
                      >
                        {st ? (
                          <RatingIcon rating={st.rating} />
                        ) : (
                          <span className="h-7 w-7 rounded-full border-2 border-border" />
                        )}
                        <span className={cn('min-w-0 flex-1 truncate text-[14px] font-medium', st && 'text-muted')}>
                          {d.title}
                        </span>
                        {d.difficulty && (
                          <span className="shrink-0 text-[11px] text-muted">
                            {'●'.repeat(d.difficulty)}
                            <span className="opacity-30">{'●'.repeat(3 - d.difficulty)}</span>
                          </span>
                        )}
                      </Pressable>
                    )
                  })}
                </div>
              </section>
            ))}

            <p className="px-1 text-center text-[12px] leading-relaxed text-muted">
              Papier + Stift bereitlegen — gerechnet, geschrieben und gesprochen wird offline.
            </p>
          </>
        )}
      </Screen>
    </div>
  )
}
