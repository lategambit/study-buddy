import { useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { Check, Minus, X, Lightbulb, PenLine, ArrowRight, ListChecks } from 'lucide-react'
import { motion } from 'framer-motion'
import { Screen, Pressable, Card } from '@/components/ui'
import { SessionTopBar } from '@/components/SessionTopBar'
import { getSubject } from '@/content/subjects'
import { getPack, topicName } from '@/content/packs'
import { useDrills } from '@/store/drills'
import { useQuiz } from '@/store/quiz'
import {
  ratingIsCorrect,
  drillAnswerShort,
  nextUndoneDrill,
  RATING_LABEL,
  type DrillRating,
} from '@/lib/drills'
import { accentStyle } from '@/lib/color'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

export function DrillScreen() {
  const { subject = '', drillId = '' } = useParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const pack = getPack(subject)
  const status = useDrills((s) => s.status)
  const setRating = useDrills((s) => s.setRating)
  const record = useQuiz((s) => s.record)

  const drills = pack?.drills ?? []
  const drill = drills.find((d) => d.id === drillId)

  const [phase, setPhase] = useState<'work' | 'solution' | 'rated'>('work')
  const [tipsShown, setTipsShown] = useState(0)
  const [given, setGiven] = useState<DrillRating | null>(null)

  if (!pack || !meta || !drill) return <Navigate to={`/lernen/${subject}/training`} replace />

  const index = drills.findIndex((d) => d.id === drillId)
  const backToList = () => navigate(`/lernen/${subject}/training`)

  function rate(r: DrillRating) {
    haptic(r === 'richtig' ? 10 : 18)
    setRating(drill!.id, r)
    // Teilweise + Falsch wandern ins Fehler-Deck (bestehende Logik via record).
    record({
      questionId: drill!.id,
      subject,
      topic: drill!.topic,
      difficulty: drill!.difficulty ?? 2,
      question: drill!.question,
      given: `Selbstbewertung: ${RATING_LABEL[r]}`,
      correct: drillAnswerShort(drill!),
      isCorrect: ratingIsCorrect(r),
    })
    setGiven(r)
    setPhase('rated')
  }

  const next = nextUndoneDrill(drills, useDrills.getState().status)

  return (
    <div style={accentStyle(meta.accent)} className="min-h-dvh bg-bg">
      <Screen>
        <SessionTopBar
          onClose={backToList}
          progress={((index + 1) / drills.length) * 100}
          counter={`${index + 1} / ${drills.length}`}
        />

        <div className="mb-2 flex items-center gap-2">
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
            {topicName(pack, drill.topic)}
          </span>
          {drill.difficulty && (
            <span className="text-[11px] text-muted">
              {'●'.repeat(drill.difficulty)}
              <span className="opacity-30">{'●'.repeat(3 - drill.difficulty)}</span>
            </span>
          )}
          {status[drill.id] && phase === 'work' && (
            <span className="text-[11px] text-muted">zuletzt: {RATING_LABEL[status[drill.id].rating]}</span>
          )}
        </div>

        <p className="text-[15px] font-semibold text-muted">{drill.title}</p>
        <h2 className="mt-1 whitespace-pre-line text-[20px] font-semibold leading-snug">
          {drill.question}
        </h2>

        {/* Tipps vor dem Lösen */}
        {phase === 'work' && drill.tips && drill.tips.length > 0 && (
          <div className="mt-4 space-y-2">
            {drill.tips.slice(0, tipsShown).map((tip, idx) => (
              <p key={idx} className="flex items-start gap-1.5 text-[13px] text-muted">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {tip}
              </p>
            ))}
            {tipsShown < drill.tips.length && (
              <Pressable
                onClick={() => setTipsShown((t) => t + 1)}
                withHaptic={false}
                className="flex items-center gap-1.5 text-[13px] font-medium text-accent"
              >
                <Lightbulb className="h-4 w-4" />
                {tipsShown === 0 ? 'Tipp' : 'Nächster Tipp'}
              </Pressable>
            )}
          </div>
        )}

        {/* Phase 1: auf Papier arbeiten */}
        {phase === 'work' && (
          <div className="mt-8">
            <div className="mb-4 flex items-center justify-center gap-2 text-[13px] text-muted">
              <PenLine className="h-4 w-4" />
              Auf Papier lösen — erst dann weiter.
            </div>
            <Pressable
              onClick={() => setPhase('solution')}
              className="w-full rounded-2xl bg-accent py-4 font-semibold text-white"
            >
              Hab ich gemacht
            </Pressable>
          </div>
        )}

        {/* Phase 2: Lösungsweg + Selbstbewertung */}
        {phase !== 'work' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
            <Card>
              <p className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-accent">
                Lösungsweg
              </p>
              <ol className="space-y-2.5">
                {drill.steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/12 text-[12px] font-bold text-accent">
                      {i + 1}
                    </span>
                    <p className="text-[15px] leading-relaxed">{s}</p>
                  </li>
                ))}
              </ol>
              {drill.result && (
                <p className="mt-4 rounded-xl bg-accent/[0.08] px-3 py-2 text-[15px] font-semibold">
                  Ergebnis: {drill.result}
                </p>
              )}
            </Card>

            {phase === 'solution' && (
              <div className="mt-5">
                <p className="mb-2 px-1 text-center text-[13px] text-muted">
                  Vergleiche mit deinem Papier — wie lief es?
                </p>
                <div className="flex gap-2.5">
                  <Pressable
                    onClick={() => rate('falsch')}
                    className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-rose-500/30 bg-rose-500/[0.07] py-3.5 font-semibold text-rose-500"
                  >
                    <X className="h-5 w-5" />
                    Falsch
                  </Pressable>
                  <Pressable
                    onClick={() => rate('teilweise')}
                    className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] py-3.5 font-semibold text-amber-500"
                  >
                    <Minus className="h-5 w-5" />
                    Teilweise
                  </Pressable>
                  <Pressable
                    onClick={() => rate('richtig')}
                    className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] py-3.5 font-semibold text-emerald-500"
                  >
                    <Check className="h-5 w-5" />
                    Richtig
                  </Pressable>
                </div>
              </div>
            )}

            {phase === 'rated' && given && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                <p
                  className={cn(
                    'mb-4 text-center text-[14px] font-medium',
                    given === 'richtig' ? 'text-emerald-500' : 'text-muted',
                  )}
                >
                  {given === 'richtig'
                    ? 'Stark! Abgehakt.'
                    : 'Kommt ins Fehler-Deck — 2× richtig wiederholt, dann fliegt es raus.'}
                </p>
                <div className="flex flex-col gap-2.5">
                  {next && next.id !== drill.id ? (
                    <Pressable
                      onClick={() => {
                        setPhase('work')
                        setTipsShown(0)
                        setGiven(null)
                        navigate(`/lernen/${subject}/training/${encodeURIComponent(next.id)}`)
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white"
                    >
                      Nächste Aufgabe
                      <ArrowRight className="h-5 w-5" />
                    </Pressable>
                  ) : (
                    <Pressable
                      onClick={backToList}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white"
                    >
                      <ListChecks className="h-5 w-5" />
                      Zur Übersicht
                    </Pressable>
                  )}
                  <Pressable
                    onClick={backToList}
                    className="w-full rounded-2xl border border-border bg-surface py-3 font-semibold"
                  >
                    Liste
                  </Pressable>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </Screen>
    </div>
  )
}
