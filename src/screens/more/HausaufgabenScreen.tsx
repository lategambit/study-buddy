import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Check, CheckSquare } from 'lucide-react'
import { Screen, AppBar, Pressable, EmptyState } from '@/components/ui'
import { Sheet } from '@/components/Sheet'
import { SUBJECTS, getSubject } from '@/content/subjects'
import { usePlanner, daysUntil, isOverdue, todayISO } from '@/store/planner'
import { cn } from '@/lib/cn'

function dueText(due: string): string {
  const d = daysUntil(due)
  if (d < 0) return `${-d} Tag(e) überfällig`
  if (d === 0) return 'heute fällig'
  if (d === 1) return 'morgen fällig'
  return `in ${d} Tagen`
}

export function HausaufgabenScreen() {
  const navigate = useNavigate()
  const { homework, addHomework, toggleHomework, deleteHomework } = usePlanner()
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('mathe')
  const [text, setText] = useState('')
  const [due, setDue] = useState(todayISO())

  const openItems = homework
    .filter((h) => !h.done)
    .sort((a, b) => a.due.localeCompare(b.due))
  const doneItems = homework.filter((h) => h.done)

  function save() {
    if (!text.trim()) return
    addHomework({ subject, text: text.trim(), due })
    setText('')
    setOpen(false)
  }

  return (
    <Screen>
      <AppBar
        title="Hausaufgaben"
        onBack={() => navigate('/mehr')}
        right={
          <Pressable onClick={() => setOpen(true)} className="flex h-9 items-center gap-1 rounded-full bg-accent px-3 text-[14px] font-semibold text-white">
            <Plus className="h-4 w-4" />
            Neu
          </Pressable>
        }
      />

      {homework.length === 0 ? (
        <EmptyState icon={<CheckSquare className="h-6 w-6" />} title="Alles erledigt" hint="Trag deine Hausaufgaben ein, dann tauchen die heute fälligen auch im Heute-Tab auf." />
      ) : (
        <div className="space-y-2">
          {openItems.map((h) => {
            const meta = getSubject(h.subject)
            const over = isOverdue(h)
            return (
              <div key={h.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5">
                <button onClick={() => toggleHomework(h.id)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-border" aria-label="erledigt" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{h.text}</p>
                  <p className={cn('text-[12px]', over ? 'font-semibold text-rose-500' : 'text-muted')}>
                    {meta?.emoji} {meta?.name} · {dueText(h.due)}
                  </p>
                </div>
                <button onClick={() => deleteHomework(h.id)} className="text-muted hover:text-rose-500">
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </div>
            )
          })}

          {doneItems.length > 0 && (
            <>
              <p className="px-1 pt-4 text-[12px] font-semibold uppercase tracking-wide text-muted">Erledigt</p>
              {doneItems.map((h) => (
                <div key={h.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface/50 p-3.5">
                  <button onClick={() => toggleHomework(h.id)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-white" aria-label="wieder offen">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </button>
                  <p className="min-w-0 flex-1 truncate text-[15px] text-muted line-through">{h.text}</p>
                  <button onClick={() => deleteHomework(h.id)} className="text-muted hover:text-rose-500">
                    <Trash2 className="h-[18px] w-[18px]" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Hausaufgabe">
        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Fach</p>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="mb-4 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none">
          {SUBJECTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>
        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Aufgabe</p>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. S. 42 Nr. 3–5" className="mb-4 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-accent" />
        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Fällig am</p>
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="mb-5 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none" />
        <Pressable onClick={save} disabled={!text.trim()} className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white disabled:opacity-40">
          Speichern
        </Pressable>
      </Sheet>
    </Screen>
  )
}
