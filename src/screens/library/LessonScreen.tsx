import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { LessonPlayer } from '@/components/LessonPlayer'
import { getBook } from '@/content/books'
import { accentStyle } from '@/lib/color'

export function LessonScreen() {
  const { slug = '', lessonId = '' } = useParams()
  const navigate = useNavigate()
  const book = getBook(slug)
  const lesson = book?.lessons.find((l) => l.id === lessonId)

  if (!book || !lesson) return <Navigate to="/bibliothek/buecher" replace />

  return (
    <div style={accentStyle(book.accentColor)} className="min-h-dvh bg-bg">
      <LessonPlayer slug={slug} lesson={lesson} onExit={() => navigate(`/bibliothek/buecher/${slug}`)} />
    </div>
  )
}
