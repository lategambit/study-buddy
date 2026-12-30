import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { Check, Play } from 'lucide-react'
import { Screen, AppBar, Card, Pressable } from '@/components/ui'
import { getBook } from '@/content/books'
import { useBooks, lessonKey } from '@/store/books'
import { accentStyle } from '@/lib/color'
import { cn } from '@/lib/cn'

export function BookScreen() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const book = getBook(slug)
  const completed = useBooks((s) => s.completed)

  if (!book) return <Navigate to="/bibliothek/buecher" replace />

  return (
    <div style={accentStyle(book.accentColor)}>
      <Screen>
        <AppBar title={book.title} subtitle={book.author} onBack={() => navigate(-1)} />
        <p className="mb-6 px-1 text-[15px] leading-relaxed text-muted">{book.tagline}</p>

        <div className="space-y-2.5">
          {book.lessons.map((lesson, idx) => {
            const isDone = completed.includes(lessonKey(slug, lesson.id))
            return (
              <Pressable
                key={lesson.id}
                onClick={() =>
                  navigate(`/bibliothek/buecher/${encodeURIComponent(slug)}/${encodeURIComponent(lesson.id)}`)
                }
                className="w-full text-left"
              >
                <Card className="flex items-center gap-3.5 p-4">
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold',
                      isDone ? 'bg-accent text-white' : 'bg-accent/12 text-accent',
                    )}
                  >
                    {isDone ? <Check className="h-5 w-5" strokeWidth={3} /> : idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{lesson.title}</p>
                    <p className="text-[12px] text-muted">{lesson.cards.length} Karten · 5 Min</p>
                  </div>
                  <Play className="h-5 w-5 shrink-0 text-muted" fill="currentColor" />
                </Card>
              </Pressable>
            )
          })}
        </div>
      </Screen>
    </div>
  )
}
