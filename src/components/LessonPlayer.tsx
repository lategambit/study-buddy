import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X, Bookmark, Check, Sparkles, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { BookCard, Lesson } from '@/content/books/types'
import { VISUALS } from '@/content/books/visuals'
import {
  SortCardView,
  ClassifyCardView,
  StepsCardView,
  PredictCardView,
  ManipulateCardView,
} from '@/components/lesson/InteractiveCards'
import { useBooks, isCardSaved } from '@/store/books'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

function FadeIn({ delay = 0, children, className }: { delay?: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function Visual({ id }: { id?: string }) {
  if (!id) return null
  const Comp = VISUALS[id]
  if (!Comp) return null
  return (
    <div className="mx-auto my-6 h-44 w-full max-w-[280px] text-accent">
      <Comp />
    </div>
  )
}

export function CardView({ card }: { card: BookCard }) {
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked != null

  switch (card.type) {
    case 'idea':
    case 'example':
      return (
        <div className="flex min-h-full shrink-0 flex-col justify-center">
          {card.icon && <FadeIn className="mb-2 text-center text-4xl">{card.icon}</FadeIn>}
          {card.type === 'example' && (
            <FadeIn delay={0.05}>
              <p className="mb-3 text-center text-[13px] font-semibold uppercase tracking-wide text-accent">
                Beispiel
              </p>
            </FadeIn>
          )}
          {card.visual && (
            <FadeIn delay={0.1}>
              <Visual id={card.visual} />
            </FadeIn>
          )}
          <FadeIn delay={0.2}>
            <p className="text-center text-[22px] font-semibold leading-snug">{card.text}</p>
          </FadeIn>
        </div>
      )

    case 'binary':
    case 'quiz': {
      const correct = card.answer
      return (
        <div className="flex min-h-full shrink-0 flex-col justify-center">
          <FadeIn>
            <p className="mb-6 text-center text-[21px] font-semibold leading-snug">{card.question}</p>
          </FadeIn>
          <FadeIn delay={0.15} className="flex flex-col gap-2.5">
            {card.options.map((opt, idx) => {
              let s: 'idle' | 'correct' | 'wrong' | 'muted' = 'idle'
              if (answered) s = idx === correct ? 'correct' : idx === picked ? 'wrong' : 'muted'
              return (
                <button
                  key={idx}
                  disabled={answered}
                  onClick={() => {
                    setPicked(idx)
                    haptic(idx === correct ? 10 : 18)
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
          </FadeIn>
          {answered && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] leading-relaxed text-muted"
            >
              {card.explanation}
            </motion.p>
          )}
        </div>
      )
    }

    case 'fillgap': {
      const parts = card.text.split('___')
      return (
        <div className="flex min-h-full shrink-0 flex-col justify-center">
          <FadeIn>
            <p className="mb-7 text-center text-[22px] font-semibold leading-relaxed">
              {parts[0]}
              <span
                className={cn(
                  'mx-1 inline-block min-w-[64px] rounded-lg border-b-2 px-2 text-center align-baseline',
                  answered
                    ? picked === card.answer
                      ? 'border-emerald-500 text-emerald-500'
                      : 'border-rose-500 text-rose-500'
                    : 'border-accent text-accent',
                )}
              >
                {picked != null ? card.chips[picked] : ' '}
              </span>
              {parts[1]}
            </p>
          </FadeIn>
          <FadeIn delay={0.15} className="flex flex-wrap justify-center gap-2.5">
            {card.chips.map((chip, idx) => (
              <button
                key={idx}
                disabled={answered}
                onClick={() => {
                  setPicked(idx)
                  haptic(idx === card.answer ? 10 : 18)
                }}
                className={cn(
                  'rounded-full border px-4 py-2 text-[15px] font-medium transition-colors',
                  answered && idx === card.answer
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                    : answered && idx === picked
                      ? 'border-rose-500/50 bg-rose-500/10 text-rose-500'
                      : 'border-border bg-surface',
                )}
              >
                {chip}
              </button>
            ))}
          </FadeIn>
        </div>
      )
    }

    case 'recap':
      return (
        <div className="flex min-h-full shrink-0 flex-col justify-center">
          <FadeIn className="mb-5 flex items-center justify-center gap-2 text-accent">
            <Sparkles className="h-5 w-5" />
            <p className="text-[13px] font-semibold uppercase tracking-wide">Das Wichtigste</p>
          </FadeIn>
          <div className="flex flex-col gap-3">
            {card.points.map((p, idx) => (
              <FadeIn key={idx} delay={0.15 + idx * 0.12}>
                <div className="flex gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[13px] font-bold text-accent">
                    {idx + 1}
                  </span>
                  <p className="text-[16px] leading-snug">{p}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      )

    case 'cta':
      return <CtaView card={card} />

    case 'sort':
      return <SortCardView card={card} />
    case 'classify':
      return <ClassifyCardView card={card} />
    case 'steps':
      return <StepsCardView card={card} />
    case 'predict':
      return <PredictCardView card={card} />
    case 'manipulate':
      return <ManipulateCardView card={card} />
  }
}

function CtaView({ card }: { card: Extract<BookCard, { type: 'cta' }> }) {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-full shrink-0 flex-col justify-center text-center">
      <FadeIn className="mb-3 text-4xl">{card.icon ?? '🚀'}</FadeIn>
      <FadeIn delay={0.1}>
        <p className="mb-6 text-[22px] font-semibold leading-snug">{card.text}</p>
      </FadeIn>
      <FadeIn delay={0.25}>
        <button
          onClick={() => navigate(card.to)}
          className="mx-auto flex items-center gap-2 rounded-2xl bg-accent px-6 py-3.5 font-semibold text-white"
        >
          {card.label}
          <ArrowRight className="h-5 w-5" />
        </button>
      </FadeIn>
    </div>
  )
}

const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? 260 : -260, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -260 : 260, opacity: 0 }),
}

export function LessonPlayer({
  slug,
  lesson,
  onExit,
  onCompleted,
  doneActions,
}: {
  slug: string
  lesson: Lesson
  onExit: () => void
  /** zusätzlich zum Buch-Fortschritt aufgerufen, sobald die Lesson abgeschlossen ist */
  onCompleted?: () => void
  /** ersetzt den Standard-"Fertig"-Button auf dem Abschluss-Screen (z. B. Pfad-CTAs) */
  doneActions?: ReactNode
}) {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [done, setDone] = useState(false)
  const saved = useBooks((s) => s.saved)
  const toggleSave = useBooks((s) => s.toggleSave)
  const completeLesson = useBooks((s) => s.completeLesson)

  const cards = lesson.cards
  const card = cards[i]
  const cardIsSaved = isCardSaved(saved, slug, lesson.id, i)

  function go(delta: number) {
    const ni = i + delta
    if (ni < 0) return
    if (ni >= cards.length) {
      completeLesson(slug, lesson.id)
      onCompleted?.()
      setDone(true)
      haptic(12)
      return
    }
    setDir(delta)
    setI(ni)
  }

  if (done) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 18 }}
          className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-accent/15 text-accent"
        >
          <Check className="h-12 w-12" strokeWidth={2.5} />
        </motion.div>
        <h2 className="text-2xl font-bold">Lesson geschafft!</h2>
        <p className="mt-1 text-muted">Zählt zu deinem Streak.</p>
        <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
          {doneActions ?? (
            <button onClick={onExit} className="w-full rounded-2xl bg-accent py-4 font-semibold text-white">
              Fertig
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* top bar */}
      <div className="flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),1rem)]">
        <button
          onClick={onExit}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex flex-1 gap-1">
          {cards.map((_, idx) => (
            <div key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: idx < i ? '100%' : idx === i ? '100%' : '0%' }}
              />
            </div>
          ))}
        </div>
        <button
          onClick={() => {
            haptic(8)
            toggleSave({ slug, lessonId: lesson.id, index: i })
          }}
          className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full border', cardIsSaved ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-muted')}
          aria-label="Karte speichern"
        >
          <Bookmark className="h-[18px] w-[18px]" fill={cardIsSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* card area */}
      <div className="relative flex-1">
        <AnimatePresence custom={dir} mode="popLayout" initial={false}>
          <motion.div
            key={i}
            custom={dir}
            variants={reduce ? undefined : slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70) go(1)
              else if (info.offset.x > 70) go(-1)
            }}
            className="absolute inset-0 mx-auto flex max-w-screen flex-col overflow-y-auto overflow-x-hidden px-6 pb-28 pt-4"
          >
            <CardView card={card} />
          </motion.div>
        </AnimatePresence>

        {/* edge tap zones for navigation (don't cover the centre) */}
        <button
          aria-label="zurück"
          onClick={() => go(-1)}
          className="absolute bottom-0 left-0 top-0 w-[14%]"
        />
        <button
          aria-label="weiter"
          onClick={() => go(1)}
          className="absolute bottom-0 right-0 top-0 w-[14%]"
        />
      </div>

      {/* hint */}
      <div className="pad-safe-bottom pointer-events-none pb-5 text-center text-[12px] text-muted">
        Wischen oder an den Rand tippen · {i + 1} / {cards.length}
      </div>
    </div>
  )
}
