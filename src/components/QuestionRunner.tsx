import { useMemo, useState } from 'react'
import { X, Check, Lightbulb, ChevronRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { Pressable, Card } from './ui'
import type { QuizQuestion } from '@/content/schema'
import { checkNumber, shuffle } from '@/lib/quizEngine'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

function parseNum(s: string): number {
  return parseFloat(s.trim().replace(',', '.'))
}

/**
 * Runs ONE quiz question through its answer → feedback lifecycle.
 * Internal UI state resets automatically when the parent swaps the `key`.
 */
export function QuestionRunner({
  question: q,
  topicLabel,
  onResult,
  onNext,
  nextLabel = 'Weiter',
}: {
  question: QuizQuestion
  topicLabel?: string
  onResult: (isCorrect: boolean, given: string, correct: string) => void
  onNext: () => void
  nextLabel?: string
}) {
  const [phase, setPhase] = useState<'answer' | 'feedback'>('answer')
  const [picked, setPicked] = useState<number | null>(null)
  const [numInput, setNumInput] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [tipsShown, setTipsShown] = useState(0)
  const [lastCorrect, setLastCorrect] = useState(false)

  const correctAnswerText =
    q.type === 'choice' && q.options && typeof q.answer === 'number'
      ? q.options[q.answer]
      : String(q.answer ?? '')

  // Choice-Optionen pro Frage mischen, damit die richtige Antwort nicht immer
  // an derselben Stelle steht.
  const choice = useMemo(() => {
    if (q.type !== 'choice' || !q.options) return null
    const order = shuffle(q.options.map((_, i) => i))
    return {
      options: order.map((i) => q.options![i]),
      correctPos: order.indexOf(q.answer as number),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id])

  function commit(isCorrect: boolean, given: string, correctStr: string) {
    haptic(isCorrect ? 10 : 18)
    setLastCorrect(isCorrect)
    setPhase('feedback')
    onResult(isCorrect, given, correctStr)
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {topicLabel && (
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
            {topicLabel}
          </span>
        )}
        <span className="text-[11px] text-muted">
          {'●'.repeat(q.difficulty)}
          <span className="opacity-30">{'●'.repeat(3 - q.difficulty)}</span>
        </span>
      </div>

      <h2 className="text-[21px] font-semibold leading-snug">{q.question}</h2>

      {phase === 'answer' && q.tips && q.tips.length > 0 && (
        <div className="mt-3 space-y-2">
          {q.tips.slice(0, tipsShown).map((tip, idx) => (
            <p key={idx} className="flex items-start gap-1.5 text-[13px] text-muted">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              {tip}
            </p>
          ))}
          {tipsShown < q.tips.length && (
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

      <div className="mt-5">
        {q.type === 'choice' && choice && (
          <div className="flex flex-col gap-2.5">
            {choice.options.map((opt, idx) => {
              const isAnswer = idx === choice.correctPos
              const isPicked = idx === picked
              let state: 'idle' | 'correct' | 'wrong' | 'muted' = 'idle'
              if (phase === 'feedback') {
                if (isAnswer) state = 'correct'
                else if (isPicked) state = 'wrong'
                else state = 'muted'
              }
              return (
                <Pressable
                  key={idx}
                  disabled={phase === 'feedback'}
                  onClick={() => {
                    setPicked(idx)
                    commit(idx === choice.correctPos, opt, correctAnswerText)
                  }}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px] transition-colors',
                    state === 'idle' && 'border-border bg-surface',
                    state === 'correct' && 'border-emerald-500/40 bg-emerald-500/10',
                    state === 'wrong' && 'border-rose-500/40 bg-rose-500/10',
                    state === 'muted' && 'border-border bg-surface opacity-50',
                  )}
                >
                  <span>{opt}</span>
                  {state === 'correct' && <Check className="h-5 w-5 shrink-0 text-emerald-500" />}
                  {state === 'wrong' && <X className="h-5 w-5 shrink-0 text-rose-500" />}
                </Pressable>
              )
            })}
          </div>
        )}

        {q.type === 'number' && (
          <div>
            <input
              inputMode="decimal"
              value={numInput}
              disabled={phase === 'feedback'}
              onChange={(e) => setNumInput(e.target.value)}
              placeholder="Deine Antwort"
              className="w-full rounded-2xl border border-border bg-surface px-4 py-3.5 text-[18px] outline-none focus:border-accent"
            />
            {phase === 'answer' && (
              <Pressable
                onClick={() => {
                  const val = parseNum(numInput)
                  if (Number.isNaN(val)) return
                  commit(checkNumber(val, q.answer as number, q.tolerance ?? 0), numInput || '–', String(q.answer))
                }}
                disabled={numInput.trim() === ''}
                className="mt-3 w-full rounded-2xl bg-accent py-3.5 font-semibold text-white disabled:opacity-40"
              >
                Prüfen
              </Pressable>
            )}
          </div>
        )}

        {q.type === 'selfcheck' && (
          <div>
            {!revealed ? (
              <Pressable
                onClick={() => setRevealed(true)}
                className="w-full rounded-2xl border border-border bg-surface py-3.5 font-semibold"
              >
                Auf Papier lösen → Musterlösung aufdecken
              </Pressable>
            ) : (
              <Card className="bg-accent/[0.06]">
                <p className="text-[13px] font-semibold uppercase tracking-wide text-accent">Musterlösung</p>
                <p className="mt-1.5 text-[16px] font-medium">{String(q.answer)}</p>
              </Card>
            )}
            {revealed && phase === 'answer' && (
              <div className="mt-3 flex gap-3">
                <Pressable
                  onClick={() => commit(false, 'selbst: nicht gekonnt', String(q.answer))}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-3.5 font-semibold"
                >
                  <X className="h-5 w-5 text-rose-500" />
                  Nicht gekonnt
                </Pressable>
                <Pressable
                  onClick={() => commit(true, 'selbst: gekonnt', String(q.answer))}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-semibold text-white"
                >
                  <Check className="h-5 w-5" />
                  Gekonnt
                </Pressable>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === 'feedback' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
          <Card
            className={cn(
              'border',
              lastCorrect
                ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                : 'border-rose-500/30 bg-rose-500/[0.06]',
            )}
          >
            <p
              className={cn(
                'mb-1.5 flex items-center gap-1.5 text-[15px] font-semibold',
                lastCorrect ? 'text-emerald-500' : 'text-rose-500',
              )}
            >
              {lastCorrect ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
              {lastCorrect ? 'Richtig' : 'Leider falsch'}
            </p>
            <p className="text-[15px] leading-relaxed text-text">{q.explanation}</p>
          </Card>
          <Pressable
            onClick={onNext}
            className="mt-4 flex w-full items-center justify-center gap-1 rounded-2xl bg-accent py-4 font-semibold text-white"
          >
            {nextLabel}
            <ChevronRight className="h-5 w-5" />
          </Pressable>
        </motion.div>
      )}
    </div>
  )
}
