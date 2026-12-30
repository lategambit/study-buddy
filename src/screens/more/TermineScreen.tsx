import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, CalendarClock } from 'lucide-react'
import { Screen, AppBar, Card, Pressable, EmptyState } from '@/components/ui'
import { Sheet } from '@/components/Sheet'
import { SUBJECTS, getSubject } from '@/content/subjects'
import {
  usePlanner,
  upcomingTermine,
  daysUntil,
  todayISO,
  TERMIN_LABEL,
  type TerminType,
} from '@/store/planner'
import { cn } from '@/lib/cn'

const TYPES: TerminType[] = ['schulaufgabe', 'ex', 'referat', 'abgabe']

export function countdownText(date: string): string {
  const d = daysUntil(date)
  if (d === 0) return 'heute'
  if (d === 1) return 'morgen'
  return `in ${d} Tagen`
}

export function TermineScreen() {
  const navigate = useNavigate()
  const { termine, addTermin, deleteTermin } = usePlanner()
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('mathe')
  const [type, setType] = useState<TerminType>('schulaufgabe')
  const [date, setDate] = useState(todayISO())

  const list = upcomingTermine(termine)

  function save() {
    addTermin({ subject, type, date })
    setOpen(false)
  }

  return (
    <Screen>
      <AppBar
        title="Termine"
        subtitle="Klassenarbeiten & Co."
        onBack={() => navigate('/mehr')}
        right={
          <Pressable onClick={() => setOpen(true)} className="flex h-9 items-center gap-1 rounded-full bg-accent px-3 text-[14px] font-semibold text-white">
            <Plus className="h-4 w-4" />
            Neu
          </Pressable>
        }
      />

      {list.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-6 w-6" />} title="Keine Termine" hint="Trage deine nächste Klassenarbeit ein — dann zählt die App runter." />
      ) : (
        <div className="space-y-2">
          {list.map((t) => {
            const meta = getSubject(t.subject)
            const d = daysUntil(t.date)
            return (
              <Card key={t.id} className="flex items-center gap-3.5 p-4">
                <span className="text-2xl">{meta?.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">
                    {meta?.name} · {TERMIN_LABEL[t.type]}
                  </p>
                  <p className="text-[13px] text-muted">{t.date}</p>
                </div>
                <div className="text-right">
                  <p className={cn('text-[15px] font-bold', d <= 3 ? 'text-accent' : 'text-text')}>{countdownText(t.date)}</p>
                </div>
                <button onClick={() => deleteTermin(t.id)} className="text-muted hover:text-rose-500">
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </Card>
            )
          })}
        </div>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Termin eintragen">
        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Fach</p>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="mb-4 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none">
          {SUBJECTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>

        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Typ</p>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {TYPES.map((ty) => (
            <button key={ty} onClick={() => setType(ty)} className={cn('rounded-2xl border py-2.5 text-[14px] font-semibold', type === ty ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface')}>
              {TERMIN_LABEL[ty]}
            </button>
          ))}
        </div>

        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Datum</p>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mb-5 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none" />

        <Pressable onClick={save} className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white">
          Speichern
        </Pressable>
      </Sheet>
    </Screen>
  )
}
