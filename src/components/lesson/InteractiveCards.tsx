// Interaktive Lesson-Karten (erst tun, dann erklären).
// Jede Karte stoppt Pointer-Events auf ihren Bedienelementen, damit das Ziehen
// am Regler / Tippen nicht das Wischen-zur-nächsten-Karte des LessonPlayers
// auslöst. Reine Prüf-Logik kommt aus src/lib/lessonInteractions.

import { useMemo, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Check, X, Lightbulb, Hand } from 'lucide-react'
import type {
  SortCard,
  ClassifyCard,
  StepsCard,
  PredictCard,
  ManipulateCard,
} from '@/content/books/types'
import { INTERACTIVE_VISUALS, VISUALS } from '@/content/books/visuals'
import {
  isSortedSequence,
  seededShuffle,
  gradeClassify,
  hitsTarget,
  formatLive,
} from '@/lib/lessonInteractions'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

/** Bedienbereich, der Karten-Swipe/Drag des Players nicht auslöst. */
function Touch({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div onPointerDownCapture={(e) => e.stopPropagation()} className={className}>
      {children}
    </div>
  )
}

function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function Reveal({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-5 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] leading-relaxed text-muted"
    >
      {children}
    </motion.div>
  )
}

function DoFirst({ label }: { label: string }) {
  return (
    <div className="mb-4 flex items-center justify-center gap-1.5 text-[12px] font-medium text-accent">
      <Hand className="h-3.5 w-3.5" />
      {label}
    </div>
  )
}

// --- sort --------------------------------------------------------------------

export function SortCardView({ card }: { card: SortCard }) {
  const seed = useMemo(() => hashSeed(card.prompt), [card.prompt])
  const display = useMemo(
    () => seededShuffle(card.items.map((t, i) => ({ t, pos: i })), seed),
    [card.items, seed],
  )
  const [picked, setPicked] = useState<number[]>([]) // korrekte Positionen in Tipp-Reihenfolge
  const done = picked.length === card.items.length
  const ok = done && isSortedSequence(picked, card.items.length)

  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center">
      <DoFirst label="Tippe in der richtigen Reihenfolge" />
      <p className="mb-5 text-center text-[19px] font-semibold leading-snug">{card.prompt}</p>
      <Touch className="flex flex-col gap-2.5">
        {display.map((it) => {
          const order = picked.indexOf(it.pos)
          const used = order >= 0
          return (
            <button
              key={it.pos}
              disabled={done || used}
              onClick={() => {
                haptic(8)
                setPicked((p) => [...p, it.pos])
              }}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-[15px] font-medium transition-colors',
                used ? 'border-accent/40 bg-accent/[0.08] text-accent' : 'border-border bg-surface',
              )}
            >
              {it.t}
              {used && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-[12px] font-bold">
                  {order + 1}
                </span>
              )}
            </button>
          )
        })}
      </Touch>
      {picked.length > 0 && !done && (
        <Touch className="mt-3 text-center">
          <button onClick={() => setPicked([])} className="text-[13px] font-medium text-muted underline">
            Zurücksetzen
          </button>
        </Touch>
      )}
      {done && (
        <Reveal>
          <span className={cn('mb-1 block font-semibold', ok ? 'text-emerald-500' : 'text-rose-500')}>
            {ok ? 'Richtig!' : 'Noch nicht — schau die Reihenfolge an.'}
          </span>
          {card.explanation}
          {!ok && (
            <Touch>
              <button onClick={() => setPicked([])} className="mt-2 block font-medium text-accent underline">
                Nochmal versuchen
              </button>
            </Touch>
          )}
        </Reveal>
      )}
    </div>
  )
}

// --- classify ----------------------------------------------------------------

export function ClassifyCardView({ card }: { card: ClassifyCard }) {
  const [assign, setAssign] = useState<(number | null)[]>(() => card.items.map(() => null))
  const correct = card.items.map((it) => it.bucket)
  const res = gradeClassify(assign, correct)

  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center">
      <DoFirst label="Ordne jedes in den richtigen Korb" />
      <p className="mb-5 text-center text-[19px] font-semibold leading-snug">{card.prompt}</p>
      <Touch className="flex flex-col gap-3">
        {card.items.map((it, i) => {
          const chosen = assign[i]
          const judged = chosen != null
          const right = chosen === it.bucket
          return (
            <div key={i} className="rounded-2xl border border-border bg-surface p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[15px] font-medium">{it.text}</span>
                {judged &&
                  (right ? <Check className="h-4 w-4 text-emerald-500" /> : <X className="h-4 w-4 text-rose-500" />)}
              </div>
              <div className="flex flex-wrap gap-2">
                {card.buckets.map((b, bi) => (
                  <button
                    key={bi}
                    onClick={() => {
                      haptic(bi === it.bucket ? 8 : 16)
                      setAssign((a) => a.map((v, idx) => (idx === i ? bi : v)))
                    }}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
                      chosen === bi && right && 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500',
                      chosen === bi && !right && 'border-rose-500/50 bg-rose-500/10 text-rose-500',
                      chosen !== bi && 'border-border bg-surface-2',
                    )}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </Touch>
      {res.done && (
        <Reveal>
          <span
            className={cn('mb-1 block font-semibold', res.allCorrect ? 'text-emerald-500' : 'text-rose-500')}
          >
            {res.allCorrect ? 'Alles richtig zugeordnet!' : `${res.correct}/${res.total} richtig — korrigiere die roten.`}
          </span>
          {card.explanation}
        </Reveal>
      )}
    </div>
  )
}

// --- steps -------------------------------------------------------------------

export function StepsCardView({ card }: { card: StepsCard }) {
  const [solved, setSolved] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [hint, setHint] = useState(false)
  const allDone = solved >= card.steps.length

  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center">
      <DoFirst label="Löse Schritt für Schritt" />
      <p className="mb-4 text-[16px] font-semibold leading-snug">{card.intro}</p>
      <Touch className="flex flex-col gap-3">
        {card.steps.slice(0, solved + 1).map((st, si) => {
          const isCurrent = si === solved && !allDone
          const stepDone = si < solved
          return (
            <div
              key={si}
              className={cn(
                'rounded-2xl border p-3.5',
                stepDone ? 'border-emerald-500/30 bg-emerald-500/[0.05]' : 'border-border bg-surface',
              )}
            >
              <div className="mb-2 flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold text-accent">
                  {si + 1}
                </span>
                <p className="text-[15px] font-medium leading-snug">{st.prompt}</p>
              </div>
              {isCurrent ? (
                <div className="flex flex-col gap-2">
                  {st.options.map((opt, oi) => {
                    const judged = picked != null
                    const right = oi === st.answer
                    return (
                      <button
                        key={oi}
                        disabled={judged && picked === st.answer}
                        onClick={() => {
                          haptic(right ? 10 : 18)
                          setPicked(oi)
                          if (right) {
                            setTimeout(() => {
                              setSolved((s) => s + 1)
                              setPicked(null)
                              setHint(false)
                            }, 550)
                          }
                        }}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-left text-[14px] font-medium transition-colors',
                          judged && oi === picked && right && 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500',
                          judged && oi === picked && !right && 'border-rose-500/50 bg-rose-500/10 text-rose-500',
                          !(judged && oi === picked) && 'border-border bg-surface-2',
                        )}
                      >
                        {opt}
                      </button>
                    )
                  })}
                  {picked != null && picked !== st.answer && st.explanation && (
                    <p className="text-[13px] text-rose-500/90">{st.explanation}</p>
                  )}
                  {st.hint && (
                    <button
                      onClick={() => setHint(true)}
                      className="flex items-center gap-1.5 text-[13px] font-medium text-accent"
                    >
                      <Lightbulb className="h-4 w-4" />
                      {hint ? st.hint : 'Tipp'}
                    </button>
                  )}
                </div>
              ) : (
                <p className="pl-7 text-[13px] text-emerald-600/80">
                  ✓ {st.options[st.answer]}
                </p>
              )}
            </div>
          )
        })}
      </Touch>
      {allDone && card.outro && <Reveal>{card.outro}</Reveal>}
    </div>
  )
}

// --- predict -----------------------------------------------------------------

export function PredictCardView({ card }: { card: PredictCard }) {
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked != null
  const Comp = card.visual ? VISUALS[card.visual] : null
  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center">
      <DoFirst label="Sag voraus — dann deck auf" />
      <p className="mb-5 text-center text-[19px] font-semibold leading-snug">{card.question}</p>
      <Touch className="flex flex-col gap-2.5">
        {card.options.map((opt, idx) => {
          let s: 'idle' | 'correct' | 'wrong' | 'muted' = 'idle'
          if (answered) s = idx === card.answer ? 'correct' : idx === picked ? 'wrong' : 'muted'
          return (
            <button
              key={idx}
              disabled={answered}
              onClick={() => {
                haptic(idx === card.answer ? 10 : 18)
                setPicked(idx)
              }}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-[16px] font-medium transition-colors',
                s === 'idle' && 'border-border bg-surface',
                s === 'correct' && 'border-emerald-500/40 bg-emerald-500/10',
                s === 'wrong' && 'border-rose-500/40 bg-rose-500/10',
                s === 'muted' && 'border-border bg-surface opacity-50',
              )}
            >
              {opt}
              {s === 'correct' && <Check className="h-5 w-5 text-emerald-500" />}
              {s === 'wrong' && <X className="h-5 w-5 text-rose-500" />}
            </button>
          )
        })}
      </Touch>
      {answered && (
        <>
          {Comp && (
            <div className="mx-auto mt-5 h-40 w-full max-w-[280px] text-accent">
              <Comp />
            </div>
          )}
          <Reveal>{card.reveal}</Reveal>
        </>
      )}
    </div>
  )
}

// --- manipulate --------------------------------------------------------------

export function ManipulateCardView({ card }: { card: ManipulateCard }) {
  const [value, setValue] = useState(card.start)
  const [solved, setSolved] = useState(false)
  const Comp = INTERACTIVE_VISUALS[card.visual]
  const onTarget = hitsTarget(value, card.target)

  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center">
      <DoFirst label="Stell den Regler ein" />
      <p className="mb-4 text-center text-[19px] font-semibold leading-snug">{card.prompt}</p>
      {Comp && (
        <div className="mx-auto h-44 w-full max-w-[300px] text-accent">
          <Comp value={value} />
        </div>
      )}
      <Touch className="mt-3">
        {card.liveLabel && (
          <p className="mb-1 text-center text-[14px] font-semibold tabular-nums">{formatLive(card.liveLabel, value)}</p>
        )}
        <input
          type="range"
          min={card.min}
          max={card.max}
          step={card.step}
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value)
            setValue(v)
            if (hitsTarget(v, card.target) && !solved) {
              haptic(12)
              setSolved(true)
            }
          }}
          className="h-2 w-full cursor-pointer rounded-full accent-accent"
        />
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>{card.min}</span>
          <span>{card.max}</span>
        </div>
      </Touch>
      {solved && (
        <Reveal>
          <span className="mb-1 block font-semibold text-emerald-500">Genau da! {onTarget ? '' : ''}</span>
          {card.explanation}
        </Reveal>
      )}
    </div>
  )
}
