import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, RotateCcw } from 'lucide-react'
import { motion } from 'framer-motion'
import { Screen, Pressable, EmptyState } from '@/components/ui'
import { SessionTopBar } from '@/components/SessionTopBar'
import { QuestionRunner } from '@/components/QuestionRunner'
import { useQuiz, errorEntries } from '@/store/quiz'
import { allQuizById, getPack, topicName } from '@/content/packs'
import type { QuizQuestion } from '@/content/schema'

interface Item {
  q: QuizQuestion
  subject: string
}

export function ErrorDeckScreen() {
  const navigate = useNavigate()
  const record = useQuiz((s) => s.record)
  const byId = useMemo(() => allQuizById(), [])

  // Snapshot the deck once so the session length is stable while we answer.
  const queue = useMemo<Item[]>(() => {
    return errorEntries(useQuiz.getState().errorDeck)
      .map((e) => ({ q: byId[e.questionId], subject: e.subject }))
      .filter((x): x is Item => !!x.q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [i, setI] = useState(0)
  const back = () => navigate('/')
  const current = queue[i]
  const done = queue.length > 0 && i >= queue.length

  function handleResult(isCorrect: boolean, given: string, correctStr: string) {
    if (!current) return
    record({
      questionId: current.q.id,
      subject: current.subject,
      topic: current.q.topic,
      difficulty: current.q.difficulty,
      question: current.q.question,
      given,
      correct: correctStr,
      isCorrect,
    })
  }

  if (queue.length === 0) {
    return (
      <Screen>
        <SessionTopBar onClose={back} />
        <div className="mt-10">
          <EmptyState
            icon={<Check className="h-7 w-7 text-accent" />}
            title="Kein Fehler im Deck"
            hint="Falsch beantwortete Quiz-Aufgaben sammeln sich hier automatisch. Gerade ist alles sauber."
          />
        </div>
      </Screen>
    )
  }

  if (done) {
    const remaining = Object.keys(useQuiz.getState().errorDeck).length
    return (
      <Screen>
        <SessionTopBar onClose={back} />
        <div className="mt-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 text-accent"
          >
            <RotateCcw className="h-10 w-10" strokeWidth={2.3} />
          </motion.div>
          <h2 className="text-2xl font-bold">Durchgearbeitet!</h2>
          <p className="mt-1 text-muted">
            {remaining === 0
              ? 'Dein Fehler-Deck ist leer. Richtig stark!'
              : `Noch ${remaining} ${remaining === 1 ? 'Aufgabe' : 'Aufgaben'} im Deck. 2× richtig in Folge → raus.`}
          </p>
          <Pressable onClick={back} className="mt-8 w-full rounded-2xl bg-accent py-4 font-semibold text-white">
            Fertig
          </Pressable>
        </div>
      </Screen>
    )
  }

  const pack = getPack(current.subject)
  return (
    <Screen>
      <SessionTopBar onClose={back} progress={(i / queue.length) * 100} counter={`${i + 1} / ${queue.length}`} />
      <QuestionRunner
        key={current.q.id}
        question={current.q}
        topicLabel={pack ? topicName(pack, current.q.topic) : current.q.topic}
        onResult={handleResult}
        onNext={() => setI((n) => n + 1)}
        nextLabel={i + 1 >= queue.length ? 'Fertig' : 'Weiter'}
      />
    </Screen>
  )
}
