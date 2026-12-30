import { useNavigate } from 'react-router-dom'
import { BookOpen, Bookmark, Check } from 'lucide-react'
import { Screen, AppBar, Pressable, EmptyState } from '@/components/ui'
import { booksSection, type BookPack } from '@/content/books'
import { useContent } from '@/content/registry'
import { useBooks, lessonProgress } from '@/store/books'

function BookCover({ book, progress, onClick }: { book: BookPack; progress: number; onClick: () => void }) {
  const done = progress >= 1
  return (
    <Pressable onClick={onClick} className="text-left">
      <div
        className="relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-3xl p-4 shadow-soft-lg"
        style={{ backgroundColor: book.accentColor }}
      >
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(155deg, rgba(255,255,255,0.22), rgba(0,0,0,0.42))' }}
        />
        <div className="relative">
          <p className="text-[18px] font-bold leading-tight text-white drop-shadow">{book.title}</p>
          <p className="mt-0.5 text-[12px] font-medium text-white/80">{book.author}</p>
        </div>
        {done && (
          <div className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-emerald-600">
            <Check className="h-4 w-4" strokeWidth={3} />
          </div>
        )}
        <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </Pressable>
  )
}

export function BooksScreen() {
  const navigate = useNavigate()
  const completed = useBooks((s) => s.completed)
  const saved = useBooks((s) => s.saved)
  useContent((s) => s.version) // re-render bei Import/Löschen
  const books = booksSection()

  return (
    <Screen>
      <AppBar title="Bücher" subtitle="Visuelle Lessons" onBack={() => navigate('/bibliothek')} />

      {saved.length > 0 && (
        <Pressable onClick={() => navigate('/bibliothek/gespeichert')} className="mb-5 w-full text-left">
          <div className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/12 text-accent">
              <Bookmark className="h-[22px] w-[22px]" />
            </div>
            <div className="flex-1">
              <p className="text-[15px] font-semibold">Gespeicherte Karten</p>
              <p className="text-[13px] text-muted">{saved.length} zum Wiederholen</p>
            </div>
          </div>
        </Pressable>
      )}

      {books.length === 0 && (
        <>
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="Noch keine Bücher"
            hint="Ein Buch-Pack ist eine JSON-Datei mit deiner eigenen Zusammenfassung. Ein Beispiel liegt im Ordner examples."
          />
          <Pressable
            onClick={() => navigate('/mehr/import-inhalt')}
            className="mt-4 w-full rounded-2xl bg-accent py-3.5 font-semibold text-white"
          >
            Buch-Pack importieren
          </Pressable>
        </>
      )}

      <div className="grid grid-cols-2 gap-4">
        {books.map((book) => (
          <BookCover
            key={book.slug}
            book={book}
            progress={lessonProgress(completed, book.slug, book.lessons.map((l) => l.id))}
            onClick={() => navigate(`/bibliothek/buecher/${encodeURIComponent(book.slug)}`)}
          />
        ))}
      </div>
    </Screen>
  )
}
