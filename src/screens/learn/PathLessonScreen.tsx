import { useEffect } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { Layers, ListChecks, ArrowRight } from 'lucide-react'
import { LessonPlayer } from '@/components/LessonPlayer'
import { getPack } from '@/content/packs'
import { getSubject } from '@/content/subjects'
import { usePath, flatLessons } from '@/store/path'
import { accentStyle } from '@/lib/color'

export function PathLessonScreen() {
  const { subject = '', lessonId = '' } = useParams()
  const navigate = useNavigate()
  const pack = getPack(subject)
  const meta = getSubject(subject)
  const markDone = usePath((s) => s.markDone)

  useEffect(() => {
    if (subject) usePath.getState().touch(subject)
  }, [subject])

  const entry = pack ? flatLessons(pack).find((f) => f.lesson.id === lessonId) : undefined
  if (!pack || !meta || !entry) return <Navigate to={`/lernen/${subject || ''}`} replace />
  const { lesson } = entry

  const backToPath = () => navigate(`/lernen/${subject}`)

  // Mathe übt nach der Lesson am besten mit Rechen-Aufgaben (Quiz),
  // die anderen Fächer mit Karteikarten — jeweils aufs Topic gefiltert.
  const practice =
    subject === 'mathe'
      ? {
          label: 'Aufgaben zu diesem Thema üben',
          icon: ListChecks,
          to: `/lernen/${subject}/quiz?topic=${encodeURIComponent(lesson.topic)}`,
        }
      : {
          label: 'Karten zu diesem Thema üben',
          icon: Layers,
          to: `/lernen/${subject}/karteikarten?topic=${encodeURIComponent(lesson.topic)}`,
        }

  return (
    <div style={accentStyle(meta.accent)} className="min-h-dvh bg-bg">
      <LessonPlayer
        slug={`pfad-${subject}`}
        lesson={{ id: lesson.id, title: lesson.title, cards: lesson.cards }}
        onExit={backToPath}
        onCompleted={() => markDone(subject, lesson.id)}
        doneActions={
          <>
            <button
              onClick={() => navigate(practice.to)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white"
            >
              <practice.icon className="h-5 w-5" />
              {practice.label}
            </button>
            <button
              onClick={backToPath}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-4 font-semibold"
            >
              Weiter im Pfad
              <ArrowRight className="h-5 w-5" />
            </button>
          </>
        }
      />
    </div>
  )
}
