import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Trash2, ArrowDown, ArrowUp, Minus, Target, Calculator } from 'lucide-react'
import { Screen, AppBar, Card, Pressable, SectionTitle, EmptyState } from '@/components/ui'
import { AddGradeSheet } from './AddGradeSheet'
import { useGrades, gradesForSubject } from '@/store/grades'
import { getSubject } from '@/content/subjects'
import {
  computeAverages,
  zeugnisnote,
  ampel,
  trend,
  plan,
  type Grade,
  type Needed,
} from '@/lib/grades'
import { accentStyle } from '@/lib/color'
import { cn } from '@/lib/cn'

const fmt = (n: number | null) => (n == null ? '—' : n.toFixed(2).replace('.', ','))
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-')
  return y ? `${d}.${m}.` : iso
}

function neededSentence(n: Needed | null, target: number, label: string): string | null {
  if (!n) return null
  if (n.kind === 'secure') return `Selbst eine 6 bei ${label} hält die ${target}.`
  if (n.kind === 'impossible') return `Über ${label} allein reicht es nicht mehr für die ${target}.`
  return `Bei ${label} brauchst du mindestens eine ${n.affordable} (Schnitt ≤ ${fmt(n.avg)}), um die ${target} zu halten.`
}

function Stepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5">
      <span className="text-[14px] text-muted">{label}</span>
      <div className="flex items-center gap-3">
        <button
          onClick={() => onChange(Math.max(0, value - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-text"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-5 text-center text-[16px] font-bold tabular-nums">{value}</span>
        <button
          onClick={() => onChange(Math.min(10, value + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function SubjectGradesScreen() {
  const { subject = '' } = useParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const config = useGrades((s) => s.subjects.find((x) => x.key === subject))
  const grades = useGrades((s) => s.grades)
  const saWeight = useGrades((s) => s.saWeight)
  const addGrade = useGrades((s) => s.addGrade)
  const deleteGrade = useGrades((s) => s.deleteGrade)
  const setTarget = useGrades((s) => s.setTarget)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [remSA, setRemSA] = useState(1)
  const [remKlein, setRemKlein] = useState(1)

  if (!meta || !config) {
    return (
      <Screen>
        <AppBar title="Fach" onBack={() => navigate('/noten')} />
        <p className="text-muted">Dieses Fach ist nicht aktiv.</p>
      </Screen>
    )
  }

  const subjectGrades = gradesForSubject(grades, subject)
  const saGrades = subjectGrades.filter((g) => g.category === 'sa')
  const kleinGrades = subjectGrades.filter((g) => g.category === 'klein')
  const { schnitt } = computeAverages(subjectGrades, config.hasSA, saWeight)
  const z = schnitt != null ? zeugnisnote(schnitt) : null

  // Trend: Effekt der neuesten Note (Schnitt mit vs. ohne die jüngste Note).
  const latest = subjectGrades[0]
  const prevSchnitt = latest
    ? computeAverages(
        subjectGrades.filter((g) => g.id !== latest.id),
        config.hasSA,
        saWeight,
      ).schnitt
    : null
  const tr = trend(schnitt, prevSchnitt)

  const a = config.target != null && schnitt != null ? ampel(schnitt, config.target) : null
  const planResult =
    config.target != null
      ? plan({
          saValues: saGrades.map((g) => g.value),
          kleinValues: kleinGrades.map((g) => g.value),
          hasSA: config.hasSA,
          saWeight,
          target: config.target,
          remainingSA: config.hasSA ? remSA : 0,
          remainingKlein: remKlein,
        })
      : null

  return (
    <div style={accentStyle(meta.accent)}>
      <Screen>
        <AppBar
          title={meta.name}
          subtitle={config.hasSA ? 'mit Klassenarbeiten' : 'ohne Klassenarbeiten'}
          onBack={() => navigate('/noten')}
          right={
            <Pressable
              onClick={() => setSheetOpen(true)}
              className="flex h-9 items-center gap-1 rounded-full bg-accent px-3 text-[14px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Note
            </Pressable>
          }
        />

        {/* Schnitt + Prognose */}
        <Card className="mb-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wide text-muted">Schnitt</p>
              <div className="flex items-center gap-2">
                <p className="text-[40px] font-bold leading-none tabular-nums">{fmt(schnitt)}</p>
                {tr !== 0 && (
                  <span className={cn('mb-1', tr === -1 ? 'text-emerald-500' : 'text-rose-500')}>
                    {tr === -1 ? <ArrowDown className="h-5 w-5" /> : <ArrowUp className="h-5 w-5" />}
                  </span>
                )}
              </div>
            </div>
            {z && (
              <div className="text-right">
                <p className="text-[13px] text-muted">Zeugnis</p>
                <p className="text-[22px] font-bold tabular-nums">
                  {z.ermessensbereich ? `${z.low}–${z.high}` : z.note}
                </p>
                {z.ermessensbereich && <p className="text-[11px] text-amber-500">Ermessensbereich</p>}
              </div>
            )}
          </div>
          {a && (
            <div
              className={cn(
                'mt-3 rounded-xl px-3 py-2 text-[13px] font-medium',
                a === 'erreicht' && 'bg-emerald-500/10 text-emerald-500',
                a === 'knapp' && 'bg-amber-500/10 text-amber-500',
                a === 'gefaehrdet' && 'bg-rose-500/10 text-rose-500',
              )}
            >
              {a === 'erreicht' && `Ziel ${config.target} erreicht`}
              {a === 'knapp' && `Ziel ${config.target} knapp — dranbleiben`}
              {a === 'gefaehrdet' && `Ziel ${config.target} gefährdet`}
            </div>
          )}
        </Card>

        {/* Zielnote */}
        <Card className="mb-4">
          <div className="mb-2 flex items-center gap-1.5">
            <Target className="h-4 w-4 text-accent" />
            <p className="text-[14px] font-semibold">Zielnote</p>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6].map((v) => (
              <button
                key={v}
                onClick={() => setTarget(subject, config.target === v ? null : v)}
                className={cn(
                  'h-10 flex-1 rounded-xl border text-[15px] font-bold tabular-nums transition-colors',
                  config.target === v
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-surface text-text',
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </Card>

        {/* Was brauche ich? */}
        {config.target != null ? (
          <Card className="mb-6">
            <div className="mb-3 flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-accent" />
              <p className="text-[14px] font-semibold">Was brauche ich?</p>
            </div>
            <div className="space-y-2">
              {config.hasSA && <Stepper label="Noch ausstehende Klassenarbeiten" value={remSA} onChange={setRemSA} />}
              <Stepper label="Noch ausstehende kleine Leistungen" value={remKlein} onChange={setRemKlein} />
            </div>
            {planResult && (
              <div className="mt-4 space-y-2 text-[14px] leading-relaxed">
                {planResult.guaranteed && (
                  <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-emerald-600 dark:text-emerald-400">
                    Selbst im schlechtesten Fall bleibt die {config.target} sicher. Entspann dich. 🌱
                  </p>
                )}
                {planResult.unreachable && (
                  <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-rose-500">
                    Die {config.target} ist rechnerisch nicht mehr erreichbar — peil die nächstbessere Note an.
                  </p>
                )}
                {!planResult.guaranteed && !planResult.unreachable && (
                  <>
                    {config.hasSA &&
                      remSA > 0 &&
                      neededSentence(planResult.neededSA, config.target, 'der nächsten Klassenarbeit') && (
                        <p className="text-muted">
                          {neededSentence(planResult.neededSA, config.target, 'der nächsten Klassenarbeit')}
                        </p>
                      )}
                    {remKlein > 0 &&
                      neededSentence(planResult.neededKlein, config.target, 'der nächsten kleinen Leistung') && (
                        <p className="text-muted">
                          {neededSentence(planResult.neededKlein, config.target, 'der nächsten kleinen Leistung')}
                        </p>
                      )}
                  </>
                )}
              </div>
            )}
          </Card>
        ) : (
          <Card className="mb-6 text-[13px] text-muted">
            Setze eine Zielnote, um den „Was brauche ich?"-Rechner und die Ampel zu nutzen.
          </Card>
        )}

        {/* Historie */}
        <SectionTitle>Notenliste</SectionTitle>
        {subjectGrades.length === 0 ? (
          <EmptyState title="Noch keine Noten" hint="Tippe oben rechts auf Note, um die erste einzutragen." />
        ) : (
          <div className="space-y-4">
            {config.hasSA && (
              <GradeGroup title="Klassenarbeiten" grades={saGrades} onDelete={deleteGrade} />
            )}
            <GradeGroup title="Kleine Leistungen" grades={kleinGrades} onDelete={deleteGrade} />
          </div>
        )}
      </Screen>

      <AddGradeSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        subjectKey={subject}
        hasSA={config.hasSA}
        onAdd={addGrade}
      />
    </div>
  )
}

function GradeGroup({
  title,
  grades,
  onDelete,
}: {
  title: string
  grades: Grade[]
  onDelete: (id: string) => void
}) {
  if (grades.length === 0) return null
  return (
    <div>
      <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {grades.map((g) => (
          <div key={g.id} className="flex items-center gap-3 px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/12 text-[15px] font-bold tabular-nums text-accent">
              {Number.isInteger(g.value) ? g.value : g.value.toString().replace('.', ',')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium">{g.type}</p>
              <p className="text-[12px] text-muted">{fmtDate(g.date)}</p>
            </div>
            <button
              onClick={() => onDelete(g.id)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-rose-500"
              aria-label="Note löschen"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
