import { useEffect, useState } from 'react'
import { Sheet } from '@/components/Sheet'
import { Pressable } from '@/components/ui'
import type { Category, Grade } from '@/lib/grades'
import { categoryLabel } from '@/store/grades'
import { cn } from '@/lib/cn'

const GRADE_VALUES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]
const KLEIN_TYPES = ['Test', 'mündlich', 'Referat', 'Mitarbeit']

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function AddGradeSheet({
  open,
  onClose,
  subjectKey,
  hasSA,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  subjectKey: string
  hasSA: boolean
  onAdd: (g: Omit<Grade, 'id'>) => void
}) {
  const [category, setCategory] = useState<Category>(hasSA ? 'sa' : 'klein')
  const [type, setType] = useState('Klassenarbeit')
  const [value, setValue] = useState<number | null>(null)
  const [date, setDate] = useState(todayISO)

  useEffect(() => {
    setType(category === 'sa' ? 'Klassenarbeit' : KLEIN_TYPES[0])
  }, [category])

  const types = category === 'sa' ? ['Klassenarbeit'] : KLEIN_TYPES

  function save() {
    if (value == null) return
    onAdd({ subject: subjectKey, category, type: type || categoryLabel(category), value, date })
    setValue(null)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Note eintragen">
      {hasSA && (
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
          {(['sa', 'klein'] as Category[]).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-xl py-2 text-[14px] font-semibold transition-colors',
                category === c ? 'bg-surface text-text shadow-soft' : 'text-muted',
              )}
            >
              {c === 'sa' ? 'Klassenarbeit' : 'Kleine Leistung'}
            </button>
          ))}
        </div>
      )}

      <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Art</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {types.map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
              type === t ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-muted',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Note</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {GRADE_VALUES.map((v) => (
          <button
            key={v}
            onClick={() => setValue(v)}
            className={cn(
              'h-11 w-11 rounded-2xl border text-[15px] font-bold tabular-nums transition-colors',
              value === v ? 'border-accent bg-accent text-white' : 'border-border bg-surface text-text',
            )}
          >
            {Number.isInteger(v) ? v : v.toString().replace('.', ',')}
          </button>
        ))}
      </div>

      <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Datum</p>
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="mb-5 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-accent"
      />

      <Pressable
        onClick={save}
        disabled={value == null}
        className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white disabled:opacity-40"
      >
        Note speichern
      </Pressable>
    </Sheet>
  )
}
