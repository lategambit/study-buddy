import { useState } from 'react'
import { Check } from 'lucide-react'
import { Screen, AppBar, Pressable } from '@/components/ui'
import { getSubject } from '@/content/subjects'
import { useGrades, type SubjectGradeConfig } from '@/store/grades'
import { cn } from '@/lib/cn'

export function OnboardingFaecher({ onDone }: { onDone: () => void }) {
  const configure = useGrades((s) => s.configure)
  const existing = useGrades((s) => s.subjects)
  const saWeight = useGrades((s) => s.saWeight)
  const setSaWeight = useGrades((s) => s.setSaWeight)
  const [subjects, setSubjects] = useState<SubjectGradeConfig[]>(existing)

  const update = (key: string, partial: Partial<SubjectGradeConfig>) =>
    setSubjects((list) => list.map((s) => (s.key === key ? { ...s, ...partial } : s)))

  return (
    <Screen>
      <AppBar title="Deine Fächer" subtitle="Einmalige Einrichtung" />
      <p className="mb-5 px-1 text-[14px] leading-relaxed text-muted">
        Wähle deine Fächer und markiere, in welchen du Klassenarbeiten schreibst (oder
        Schulaufgaben, je nach Land). Das brauchst du für den Schnitt. Noten trägst du später ein.
      </p>

      <div className="mb-5 rounded-2xl border border-border bg-surface px-3.5 py-3">
        <p className="text-[15px] font-medium">So viel zählen Klassenarbeiten</p>
        <p className="mb-2.5 text-[13px] text-muted">Im Vergleich zu Tests, mündlichen Noten und Referaten.</p>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((w) => (
            <button
              key={w}
              onClick={() => setSaWeight(w)}
              aria-pressed={saWeight === w}
              className={cn(
                'rounded-xl border py-2 text-[14px] font-semibold tabular-nums transition-colors',
                saWeight === w ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface-2 text-muted',
              )}
            >
              {w} : 1
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {subjects.map((s) => {
          const meta = getSubject(s.key)
          return (
            <div
              key={s.key}
              className={cn(
                'flex items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 py-3 transition-opacity',
                !s.enabled && 'opacity-50',
              )}
            >
              <button
                onClick={() => update(s.key, { enabled: !s.enabled })}
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors',
                  s.enabled ? 'border-accent bg-accent text-white' : 'border-border bg-surface',
                )}
                aria-label={`${meta?.name} ${s.enabled ? 'abwählen' : 'auswählen'}`}
              >
                {s.enabled && <Check className="h-4 w-4" strokeWidth={3} />}
              </button>
              <span className="text-xl">{meta?.emoji}</span>
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{meta?.name}</span>
              <button
                onClick={() => update(s.key, { hasSA: !s.hasSA })}
                disabled={!s.enabled}
                className={cn(
                  'rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors',
                  s.hasSA
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-border bg-surface-2 text-muted',
                )}
              >
                Arbeiten
              </button>
            </div>
          )
        })}
      </div>

      <Pressable
        onClick={() => {
          configure(subjects)
          onDone()
        }}
        className="mt-6 w-full rounded-2xl bg-accent py-4 font-semibold text-white"
      >
        Fächer speichern
      </Pressable>
    </Screen>
  )
}
