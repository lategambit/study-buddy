import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Target } from 'lucide-react'
import { motion } from 'framer-motion'
import { Screen, Pressable, Card } from '@/components/ui'
import { SessionTopBar } from '@/components/SessionTopBar'
import { QuestionRunner } from '@/components/QuestionRunner'
import { getSubject } from '@/content/subjects'
import { getPack, topicName } from '@/content/packs'
import type { QuizQuestion } from '@/content/schema'
import { useQuiz } from '@/store/quiz'
import { usePath, lessonStatus } from '@/store/path'
import { unlockedTopics, gateByTopic } from '@/lib/topicGating'
import { initAdaptive, applyResult, pickQuestion, shuffle, type AdaptiveState } from '@/lib/quizEngine'
import { accentStyle } from '@/lib/color'

export function QuizScreen() {
  const { subject = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const pack = getPack(subject)
  const record = useQuiz((s) => s.record)
  const pathStatus = usePath((s) => s.status)
  const unlocked = pack ? unlockedTopics(pack, (id) => lessonStatus(pathStatus, subject, id) === 'done') : null
  const gatedOut = unlocked != null && unlocked.size === 0 && (pack?.quiz.length ?? 0) > 0
  // optionaler Topic-Filter (?topic=…) — z. B. vom Lernpfad-Abschluss-CTA
  const topicFilter = searchParams.get('topic')
  const pool = useMemo(() => {
    const all = gateByTopic(pack?.quiz ?? [], unlocked)
    return shuffle(topicFilter ? all.filter((q) => q.topic === topicFilter) : all)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, topicFilter, pathStatus])

  const [len, setLen] = useState<number | null>(null)
  const [adaptive, setAdaptive] = useState<AdaptiveState>(() => initAdaptive(1))
  const [asked, setAsked] = useState<Set<string>>(new Set())
  const [current, setCurrent] = useState<QuizQuestion | null>(null)
  const [answeredCount, setAnsweredCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [weak, setWeak] = useState<Record<string, number>>({})
  const [finished, setFinished] = useState(false)

  const back = () => navigate(`/lernen/${subject}`)

  function pickNext(a: AdaptiveState, askedSet: Set<string>) {
    const q = pickQuestion(pool, a.difficulty, askedSet)
    if (!q) setFinished(true)
    else setCurrent(q)
  }

  function start(n: number) {
    const a = initAdaptive(1)
    const askedSet = new Set<string>()
    setLen(n)
    setAdaptive(a)
    setAsked(askedSet)
    setAnsweredCount(0)
    setCorrectCount(0)
    setWeak({})
    setFinished(false)
    pickNext(a, askedSet)
  }

  function handleResult(isCorrect: boolean, given: string, correctStr: string) {
    if (!current) return
    record({
      questionId: current.id,
      subject,
      topic: current.topic,
      difficulty: current.difficulty,
      question: current.question,
      given,
      correct: correctStr,
      isCorrect,
    })
    if (isCorrect) setCorrectCount((c) => c + 1)
    else setWeak((w) => ({ ...w, [current.topic]: (w[current.topic] ?? 0) + 1 }))
    setAdaptive((a) => applyResult(a, isCorrect))
  }

  function handleNext() {
    if (!current) return
    const newAsked = new Set(asked)
    newAsked.add(current.id)
    setAsked(newAsked)
    const count = answeredCount + 1
    setAnsweredCount(count)
    if (count >= (len ?? 0)) setFinished(true)
    else pickNext(adaptive, newAsked)
  }

  // --- Gesperrt: noch keine Pfad-Lektion abgeschlossen ---
  if (gatedOut) {
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={back} />
          <div className="mt-12 text-center">
            <h1 className="text-2xl font-bold">Quiz noch gesperrt</h1>
            <p className="mt-2 text-muted">
              Schließe zuerst eine Lektion im Lernpfad ab — dann kannst du ihr Thema hier testen.
            </p>
            <Pressable
              onClick={back}
              className="mt-8 w-full rounded-2xl bg-accent py-4 font-semibold text-white"
            >
              Zum Lernpfad
            </Pressable>
          </div>
        </Screen>
      </div>
    )
  }

  // --- Start ---
  if (len == null) {
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={back} />
          <div className="mt-8 text-center">
            <h1 className="text-2xl font-bold">Quiz · {meta?.name}</h1>
            <p className="mt-2 text-muted">Adaptive Aufgaben – passt sich an, je nachdem wie es läuft.</p>
          </div>
          <div className="mt-8 flex flex-col gap-3">
            <Pressable onClick={() => start(5)} className="rounded-2xl bg-accent py-4 font-semibold text-white">
              5 Aufgaben · kurz
            </Pressable>
            <Pressable onClick={() => start(10)} className="rounded-2xl border border-border bg-surface py-4 font-semibold">
              10 Aufgaben · gründlich
            </Pressable>
          </div>
        </Screen>
      </div>
    )
  }

  // --- Result ---
  if (finished) {
    const weakTopics = Object.entries(weak).sort((a, b) => b[1] - a[1])
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={back} />
          <div className="mt-8 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 text-accent"
            >
              <Target className="h-10 w-10" strokeWidth={2.3} />
            </motion.div>
            <h2 className="text-2xl font-bold">
              {correctCount} / {answeredCount} richtig
            </h2>
            <p className="mt-1 text-muted">
              {correctCount === answeredCount
                ? 'Perfekt! Stark.'
                : 'Falsche Aufgaben sind jetzt in deinem Fehler-Deck.'}
            </p>
          </div>

          {weakTopics.length > 0 && pack && (
            <Card className="mt-7">
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">Dran bleiben</p>
              <div className="flex flex-col gap-1.5">
                {weakTopics.map(([topic, n]) => (
                  <div key={topic} className="flex items-center justify-between text-[15px]">
                    <span>{topicName(pack, topic)}</span>
                    <span className="text-muted">{n} Fehler</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="mt-7 flex flex-col gap-3">
            <Pressable onClick={() => start(len)} className="rounded-2xl bg-accent py-4 font-semibold text-white">
              Nochmal
            </Pressable>
            <Pressable onClick={back} className="rounded-2xl border border-border bg-surface py-4 font-semibold">
              Fertig
            </Pressable>
          </div>
        </Screen>
      </div>
    )
  }

  if (!current) return null

  return (
    <div style={meta ? accentStyle(meta.accent) : undefined}>
      <Screen>
        <SessionTopBar onClose={back} progress={(answeredCount / len) * 100} counter={`${answeredCount + 1} / ${len}`} />
        <QuestionRunner
          key={current.id}
          question={current}
          topicLabel={pack ? topicName(pack, current.topic) : current.topic}
          onResult={handleResult}
          onNext={handleNext}
          nextLabel={answeredCount + 1 >= len ? 'Ergebnis' : 'Weiter'}
        />
      </Screen>
    </div>
  )
}
