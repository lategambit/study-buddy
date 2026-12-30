import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, SlidersHorizontal, GraduationCap } from 'lucide-react'
import { Screen, AppBar, Card, Pressable, SectionTitle, EmptyState } from '@/components/ui'
import { OnboardingFaecher } from './grades/OnboardingFaecher'
import { useGrades, enabledSubjects, gradesForSubject } from '@/store/grades'
import { getSubject } from '@/content/subjects'
import { computeAverages, zeugnisnote, ampel, avg, type Ampel } from '@/lib/grades'
import { cn } from '@/lib/cn'

function fmt(n: number | null): string {
  return n == null ? '—' : n.toFixed(2).replace('.', ',')
}

function zeugnisLabel(schnitt: number | null): string {
  if (schnitt == null) return '—'
  const z = zeugnisnote(schnitt)
  return z.ermessensbereich ? `${z.low}–${z.high}` : `${z.note}`
}

const AMPEL_COLOR: Record<Ampel, string> = {
  erreicht: 'bg-emerald-500',
  knapp: 'bg-amber-500',
  gefaehrdet: 'bg-rose-500',
}

export function GradesScreen() {
  const navigate = useNavigate()
  const configured = useGrades((s) => s.configured)
  const subjects = useGrades((s) => s.subjects)
  const grades = useGrades((s) => s.grades)
  const saWeight = useGrades((s) => s.saWeight)
  const [editing, setEditing] = useState(false)

  if (!configured || editing) {
    return <OnboardingFaecher onDone={() => setEditing(false)} />
  }

  const active = enabledSubjects(subjects)
  const schnitte = active
    .map((s) => computeAverages(gradesForSubject(grades, s.key), s.hasSA, saWeight).schnitt)
    .filter((x): x is number => x != null)
  const gesamt = avg(schnitte)

  return (
    <Screen>
      <AppBar
        title="Noten"
        subtitle="Dein Schnitt"
        right={
          <Pressable
            onClick={() => setEditing(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </Pressable>
        }
      />

      {/* Gesamtschnitt */}
      <Card className="mb-6 flex items-center justify-between bg-accent/[0.06] !border-accent/20">
        <div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-muted">Gesamtschnitt</p>
          <p className="mt-0.5 text-[34px] font-bold leading-none tabular-nums">{fmt(gesamt)}</p>
        </div>
        <GraduationCap className="h-9 w-9 text-accent" strokeWidth={1.8} />
      </Card>

      <SectionTitle>Fächer</SectionTitle>
      {active.length === 0 ? (
        <EmptyState title="Keine Fächer aktiv" hint="Tippe oben rechts, um Fächer zu wählen." />
      ) : (
        <div className="space-y-2">
          {active.map((s) => {
            const meta = getSubject(s.key)
            const { schnitt } = computeAverages(gradesForSubject(grades, s.key), s.hasSA, saWeight)
            const a = s.target != null && schnitt != null ? ampel(schnitt, s.target) : null
            return (
              <Pressable key={s.key} onClick={() => navigate(`/noten/${s.key}`)} className="w-full text-left">
                <Card className="flex items-center gap-3.5 p-4">
                  <span className="text-2xl">{meta?.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[15px] font-semibold">{meta?.name}</p>
                      {a && <span className={cn('h-2 w-2 rounded-full', AMPEL_COLOR[a])} />}
                    </div>
                    <p className="text-[12px] text-muted">
                      {s.hasSA ? 'mit Klassenarbeiten' : 'ohne Klassenarbeiten'}
                      {s.target != null && ` · Ziel ${s.target}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[20px] font-bold leading-none tabular-nums">{fmt(schnitt)}</p>
                    <p className="text-[11px] text-muted">≈ {zeugnisLabel(schnitt)}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                </Card>
              </Pressable>
            )
          })}
        </div>
      )}
    </Screen>
  )
}
