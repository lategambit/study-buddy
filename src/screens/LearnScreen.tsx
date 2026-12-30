import { useNavigate } from 'react-router-dom'
import { Screen, AppBar, Pressable } from '@/components/ui'
import { type SubjectMeta } from '@/content/subjects'
import { activeSubjects } from '@/content/packs'
import { useContent } from '@/content/registry'

function SubjectCard({ subject, onOpen }: { subject: SubjectMeta; onOpen: () => void }) {
  return (
    <Pressable onClick={onOpen} withHaptic className="text-left">
      <div
        className="relative flex h-32 flex-col justify-between overflow-hidden rounded-3xl border p-4 shadow-soft border-border bg-surface"
      >
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl"
          style={{ backgroundColor: `${subject.accent}26` }}
        />
        <div className="flex items-start justify-between">
          <span className="text-3xl">{subject.emoji}</span>
        </div>
        <div>
          <p className="text-[15px] font-semibold">{subject.name}</p>
          <p className="text-[12px] text-muted">Lernpfad · Karteikarten · Quiz</p>
        </div>
      </div>
    </Pressable>
  )
}

export function LearnScreen() {
  const navigate = useNavigate()
  useContent((s) => s.version) // re-render nach Import/Löschen
  const active = activeSubjects()

  return (
    <Screen>
      <AppBar title="Lernen" subtitle="Wähle ein Fach" />
      <div className="grid grid-cols-2 gap-3">
        {active.map((s) => (
          <SubjectCard key={s.key} subject={s} onOpen={() => navigate(`/lernen/${s.key}`)} />
        ))}
      </div>
    </Screen>
  )
}
