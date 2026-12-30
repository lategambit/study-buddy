import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const MS_DAY = 86_400_000

export type TerminType = 'schulaufgabe' | 'ex' | 'referat' | 'abgabe'

export interface Termin {
  id: string
  subject: string
  type: TerminType
  date: string // ISO yyyy-mm-dd
  note?: string
}

export interface Homework {
  id: string
  subject: string
  text: string
  due: string // ISO yyyy-mm-dd
  done: boolean
  createdAt: number
}

interface PlannerStore {
  termine: Termin[]
  homework: Homework[]
  addTermin: (t: Omit<Termin, 'id'>) => void
  deleteTermin: (id: string) => void
  addHomework: (h: Omit<Homework, 'id' | 'createdAt' | 'done'>) => void
  toggleHomework: (id: string) => void
  deleteHomework: (id: string) => void
}

let c = 0
const nid = (p: string) => `${p}_${Date.now().toString(36)}_${c++}`

export const usePlanner = create<PlannerStore>()(
  persist(
    (set) => ({
      termine: [],
      homework: [],
      addTermin: (t) => set((s) => ({ termine: [...s.termine, { ...t, id: nid('t') }] })),
      deleteTermin: (id) => set((s) => ({ termine: s.termine.filter((x) => x.id !== id) })),
      addHomework: (h) =>
        set((s) => ({
          homework: [...s.homework, { ...h, id: nid('h'), done: false, createdAt: Date.now() }],
        })),
      toggleHomework: (id) =>
        set((s) => ({
          homework: s.homework.map((x) => (x.id === id ? { ...x, done: !x.done } : x)),
        })),
      deleteHomework: (id) => set((s) => ({ homework: s.homework.filter((x) => x.id !== id) })),
    }),
    { name: 'sb:planner' },
  ),
)

// --- Date helpers -----------------------------------------------------------
export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function midnight(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1).getTime()
}

/** Ganze Tage von heute bis zum Datum (heute = 0, gestern = -1). */
export function daysUntil(iso: string, today = todayISO()): number {
  return Math.round((midnight(iso) - midnight(today)) / MS_DAY)
}

export const TERMIN_LABEL: Record<TerminType, string> = {
  schulaufgabe: 'Klassenarbeit',
  ex: 'Test',
  referat: 'Referat',
  abgabe: 'Abgabe',
}

// --- Selectors --------------------------------------------------------------
export function upcomingTermine(termine: Termin[], today = todayISO()): Termin[] {
  return termine
    .filter((t) => daysUntil(t.date, today) >= 0)
    .sort((a, b) => midnight(a.date) - midnight(b.date))
}

export function nextSchulaufgabe(termine: Termin[], today = todayISO()): Termin | null {
  return upcomingTermine(termine, today).find((t) => t.type === 'schulaufgabe') ?? null
}

export function openHomework(homework: Homework[]): Homework[] {
  return homework.filter((h) => !h.done)
}

export function isOverdue(h: Homework, today = todayISO()): boolean {
  return !h.done && daysUntil(h.due, today) < 0
}

export function dueTodayOrOverdue(homework: Homework[], today = todayISO()): Homework[] {
  return openHomework(homework)
    .filter((h) => daysUntil(h.due, today) <= 0)
    .sort((a, b) => midnight(a.due) - midnight(b.due))
}
