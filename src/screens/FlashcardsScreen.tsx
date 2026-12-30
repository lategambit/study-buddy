import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { X, Check, RotateCcw, Lightbulb, Layers } from 'lucide-react'
import { motion } from 'framer-motion'
import { Screen, Pressable, EmptyState } from '@/components/ui'
import { SessionTopBar } from '@/components/SessionTopBar'
import { getSubject } from '@/content/subjects'
import { getPack } from '@/content/packs'
import { parseCloze, type Flashcard } from '@/content/schema'
import { useLeitner, dueCards } from '@/store/leitner'
import { usePath, lessonStatus } from '@/store/path'
import { unlockedTopics, gateByTopic } from '@/lib/topicGating'
import { shuffle } from '@/lib/quizEngine'
import { accentStyle } from '@/lib/color'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

export function FlashcardsScreen() {
  const { subject = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const pack = getPack(subject)
  const grade = useLeitner((s) => s.grade)
  const pathStatus = usePath((s) => s.status)

  // Path-Gating: nur Themen, deren Pfad-Lektionen abgeschlossen sind.
  const unlocked = pack ? unlockedTopics(pack, (id) => lessonStatus(pathStatus, subject, id) === 'done') : null
  const gatedOut = unlocked != null && unlocked.size === 0 && (pack?.flashcards.length ?? 0) > 0

  // optionaler Topic-Filter (?topic=…) — z. B. vom Lernpfad-Abschluss-CTA
  const topicFilter = searchParams.get('topic')
  const allCards = useMemo(() => {
    const cards = gateByTopic(pack?.flashcards ?? [], unlocked)
    return topicFilter ? cards.filter((c) => c.topic === topicFilter) : cards
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, topicFilter, pathStatus])
  const initialDue = useMemo(
    () => shuffle(dueCards(allCards, useLeitner.getState().cards, Date.now())),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [queue, setQueue] = useState<Flashcard[]>(initialDue)
  const [i, setI] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [right, setRight] = useState(0)

  const card = queue[i]
  const done = queue.length > 0 && i >= queue.length

  function startPractice() {
    setQueue(shuffle(allCards))
    setI(0)
    setRevealed(false)
    setShowHint(false)
    setRight(0)
  }

  function onGrade(correct: boolean) {
    if (!card) return
    haptic(correct ? 10 : 18)
    grade(card.id, correct)
    if (correct) setRight((r) => r + 1)
    setRevealed(false)
    setShowHint(false)
    setI((n) => n + 1)
  }

  // --- Gesperrt: noch keine Pfad-Lektion abgeschlossen ---
  if (gatedOut) {
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={() => navigate(`/lernen/${subject}`)} />
          <div className="mt-10">
            <EmptyState
              icon={<Layers className="h-7 w-7 text-accent" />}
              title="Karten noch gesperrt"
              hint="Schließe zuerst eine Lektion im Lernpfad ab — dann kannst du ihre Karten hier wiederholen."
            />
            <Pressable
              onClick={() => navigate(`/lernen/${subject}`)}
              className="mt-4 w-full rounded-2xl bg-accent px-4 py-3.5 text-center font-semibold text-white"
            >
              Zum Lernpfad
            </Pressable>
          </div>
        </Screen>
      </div>
    )
  }

  // --- Empty (nothing due) ---
  if (queue.length === 0) {
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={() => navigate(`/lernen/${subject}`)} />
          <div className="mt-10">
            <EmptyState
              icon={<Check className="h-7 w-7 text-accent" />}
              title="Keine fälligen Karten"
              hint="Alles wiederholt für heute. Du kannst trotzdem frei üben."
            />
            {allCards.length > 0 && (
              <Pressable
                onClick={startPractice}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3.5 font-semibold text-white"
              >
                <Layers className="h-5 w-5" />
                Alle {allCards.length} Karten üben
              </Pressable>
            )}
          </div>
        </Screen>
      </div>
    )
  }

  // --- Done ---
  if (done) {
    return (
      <div style={meta ? accentStyle(meta.accent) : undefined}>
        <Screen>
          <SessionTopBar onClose={() => navigate(`/lernen/${subject}`)} />
          <div className="mt-10 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 text-accent"
            >
              <Check className="h-10 w-10" strokeWidth={2.5} />
            </motion.div>
            <h2 className="text-2xl font-bold">Session fertig!</h2>
            <p className="mt-1 text-muted">
              {right} von {queue.length} gewusst
            </p>
            <div className="mt-8 flex w-full flex-col gap-3">
              <Pressable
                onClick={startPractice}
                className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3.5 font-semibold"
              >
                <RotateCcw className="h-5 w-5" />
                Alle Karten üben
              </Pressable>
              <Pressable
                onClick={() => navigate(`/lernen/${subject}`)}
                className="rounded-2xl bg-accent px-4 py-3.5 font-semibold text-white"
              >
                Fertig
              </Pressable>
            </div>
          </div>
        </Screen>
      </div>
    )
  }

  const pct = (i / queue.length) * 100

  return (
    <div style={meta ? accentStyle(meta.accent) : undefined}>
      <Screen>
        <SessionTopBar
          onClose={() => navigate(`/lernen/${subject}`)}
          progress={pct}
          counter={`${i + 1} / ${queue.length}`}
        />

        <div className="mt-2">
          <CardFace card={card} revealed={revealed} onReveal={() => setRevealed(true)} />

          {/* hint */}
          {!revealed && card.hint && (
            <div className="mt-4 flex justify-center">
              {showHint ? (
                <p className="flex items-center gap-1.5 text-[13px] text-muted">
                  <Lightbulb className="h-4 w-4 text-accent" />
                  {card.hint}
                </p>
              ) : (
                <Pressable
                  onClick={() => setShowHint(true)}
                  withHaptic={false}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-muted"
                >
                  <Lightbulb className="h-4 w-4" />
                  Tipp anzeigen
                </Pressable>
              )}
            </div>
          )}
        </div>

        {/* action bar */}
        <div className="fixed inset-x-0 bottom-0 pad-safe-bottom">
          <div className="mx-auto max-w-screen px-5 pb-4">
            {revealed ? (
              <div className="flex gap-3">
                <Pressable
                  onClick={() => onGrade(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-4 font-semibold text-text"
                >
                  <X className="h-5 w-5 text-rose-500" />
                  Wusste ich nicht
                </Pressable>
                <Pressable
                  onClick={() => onGrade(true)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white"
                >
                  <Check className="h-5 w-5" />
                  Wusste ich
                </Pressable>
              </div>
            ) : (
              <Pressable
                onClick={() => setRevealed(true)}
                className="w-full rounded-2xl bg-accent py-4 font-semibold text-white"
              >
                Aufdecken
              </Pressable>
            )}
          </div>
        </div>
      </Screen>
    </div>
  )
}

function CardFace({
  card,
  revealed,
  onReveal,
}: {
  card: Flashcard
  revealed: boolean
  onReveal: () => void
}) {
  if (card.type === 'cloze' && card.cloze) {
    return (
      <button
        onClick={onReveal}
        className="block min-h-[16rem] w-full rounded-3xl border border-border bg-surface px-6 py-10 text-left shadow-soft"
      >
        <p className="text-[21px] font-medium leading-relaxed">
          {parseCloze(card.cloze).map((seg, idx) =>
            seg.gap ? (
              <span
                key={idx}
                className={cn(
                  'mx-0.5 inline-block rounded-md px-1.5 align-baseline transition-colors',
                  revealed ? 'bg-accent/15 font-semibold text-accent' : 'bg-surface-2 text-transparent',
                )}
              >
                {revealed ? seg.text : '▢▢▢'}
              </span>
            ) : (
              <span key={idx}>{seg.text}</span>
            ),
          )}
        </p>
        {revealed && card.back && (
          <p className="mt-6 border-t border-border pt-4 text-[15px] leading-relaxed text-muted">
            {card.back}
          </p>
        )}
      </button>
    )
  }

  // classic — 3D flip
  return (
    <div style={{ perspective: 1400 }} className="w-full">
      <motion.button
        onClick={onReveal}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative block min-h-[16rem] w-full"
      >
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="flex min-h-[16rem] w-full items-center justify-center rounded-3xl border border-border bg-surface px-6 py-10 text-center shadow-soft"
        >
          <p className="text-[22px] font-semibold leading-snug">{card.front}</p>
        </div>
        <div
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          className="absolute inset-0 flex min-h-[16rem] w-full items-center justify-center rounded-3xl border border-accent/30 bg-accent/[0.06] px-6 py-10 text-center"
        >
          <p className="text-[19px] leading-relaxed">{card.back}</p>
        </div>
      </motion.button>
    </div>
  )
}
