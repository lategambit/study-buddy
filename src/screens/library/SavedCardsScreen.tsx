import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X, BookmarkX, Bookmark } from 'lucide-react'
import { Screen, AppBar, EmptyState } from '@/components/ui'
import { CardView } from '@/components/LessonPlayer'
import { getBook } from '@/content/books'
import type { BookCard } from '@/content/books/types'
import { useBooks, type SavedCard } from '@/store/books'
import { accentStyle } from '@/lib/color'
import { cn } from '@/lib/cn'

interface Item {
  sc: SavedCard
  card: BookCard
  accent: string
}

const slide = {
  enter: (d: number) => ({ x: d > 0 ? 240 : -240, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d > 0 ? -240 : 240, opacity: 0 }),
}

export function SavedCardsScreen() {
  const navigate = useNavigate()
  const toggleSave = useBooks((s) => s.toggleSave)
  const reduce = useReducedMotion()

  // Snapshot at mount so the stack length stays stable while we browse.
  const items = useMemo<Item[]>(() => {
    return useBooks
      .getState()
      .saved.map((sc) => {
        const book = getBook(sc.slug)
        const card = book?.lessons.find((l) => l.id === sc.lessonId)?.cards[sc.index]
        return card && book ? { sc, card, accent: book.accentColor } : null
      })
      .filter((x): x is Item => x !== null)
  }, [])

  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const savedNow = useBooks((s) => s.saved)

  if (items.length === 0) {
    return (
      <Screen>
        <AppBar title="Gespeicherte Karten" onBack={() => navigate('/bibliothek/buecher')} />
        <div className="mt-8">
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title="Noch nichts gespeichert"
            hint="Tippe in einer Lesson oben rechts auf das Lesezeichen, um eine Karte hier abzulegen."
          />
        </div>
      </Screen>
    )
  }

  const item = items[i]
  const isStillSaved = savedNow.some(
    (x) => x.slug === item.sc.slug && x.lessonId === item.sc.lessonId && x.index === item.sc.index,
  )

  function go(delta: number) {
    const ni = i + delta
    if (ni < 0 || ni >= items.length) return
    setDir(delta)
    setI(ni)
  }

  return (
    <div style={accentStyle(item.accent)} className="flex min-h-dvh flex-col bg-bg">
      <div className="flex items-center gap-3 px-5 pt-[max(env(safe-area-inset-top),1rem)]">
        <button
          onClick={() => navigate('/bibliothek/buecher')}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted"
        >
          <X className="h-5 w-5" />
        </button>
        <p className="flex-1 text-center text-[14px] font-medium tabular-nums text-muted">
          {i + 1} / {items.length}
        </p>
        <button
          onClick={() => toggleSave(item.sc)}
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border',
            isStillSaved ? 'border-border bg-surface text-muted' : 'border-accent bg-accent/10 text-accent',
          )}
          aria-label={isStillSaved ? 'Entfernen' : 'Wieder speichern'}
        >
          <BookmarkX className="h-[18px] w-[18px]" />
        </button>
      </div>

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
            className={cn('absolute inset-0 mx-auto flex max-w-screen flex-col px-6 pb-24', !isStillSaved && 'opacity-50')}
          >
            <CardView card={item.card} />
          </motion.div>
        </AnimatePresence>
        <button aria-label="zurück" onClick={() => go(-1)} className="absolute bottom-0 left-0 top-0 w-[14%]" />
        <button aria-label="weiter" onClick={() => go(1)} className="absolute bottom-0 right-0 top-0 w-[14%]" />
      </div>

      <div className="pad-safe-bottom pb-5 text-center text-[12px] text-muted">Wischen zum Blättern</div>
    </div>
  )
}
