import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_SA_WEIGHT, type Grade, type Category } from '@/lib/grades'
import { SUBJECTS } from '@/content/subjects'

export type { Grade, Category } from '@/lib/grades'

export interface SubjectGradeConfig {
  key: string
  enabled: boolean
  hasSA: boolean
  target: number | null
}

interface GradesStore {
  configured: boolean
  subjects: SubjectGradeConfig[]
  grades: Grade[]
  /** Gewicht der Klassenarbeiten gegenüber den kleinen Leistungen */
  saWeight: number
  setSaWeight: (w: number) => void
  configure: (subjects: SubjectGradeConfig[]) => void
  setSubject: (key: string, partial: Partial<SubjectGradeConfig>) => void
  setTarget: (key: string, target: number | null) => void
  addGrade: (g: Omit<Grade, 'id'>) => void
  deleteGrade: (id: string) => void
}

/** Voreingestellte Fächer (alle aktiv, Klassenarbeiten-Flag aus der Registry). */
export function defaultSubjectConfig(): SubjectGradeConfig[] {
  return SUBJECTS.map((s) => ({
    key: s.key,
    enabled: true,
    hasSA: s.defaultSchulaufgaben,
    target: null,
  }))
}

let idCounter = 0
function newId(): string {
  idCounter += 1
  return `g_${Date.now().toString(36)}_${idCounter}`
}

export const useGrades = create<GradesStore>()(
  persist(
    (set) => ({
      configured: false,
      subjects: defaultSubjectConfig(),
      grades: [],
      saWeight: DEFAULT_SA_WEIGHT,
      setSaWeight: (saWeight) => set({ saWeight }),
      configure: (subjects) => set({ subjects, configured: true }),
      setSubject: (key, partial) =>
        set((s) => ({
          subjects: s.subjects.map((sub) => (sub.key === key ? { ...sub, ...partial } : sub)),
        })),
      setTarget: (key, target) =>
        set((s) => ({
          subjects: s.subjects.map((sub) => (sub.key === key ? { ...sub, target } : sub)),
        })),
      addGrade: (g) => set((s) => ({ grades: [...s.grades, { ...g, id: newId() }] })),
      deleteGrade: (id) => set((s) => ({ grades: s.grades.filter((x) => x.id !== id) })),
    }),
    { name: 'sb:grades' },
  ),
)

// --- Selectors --------------------------------------------------------------
export function gradesForSubject(grades: Grade[], subject: string): Grade[] {
  return grades
    .filter((g) => g.subject === subject)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
}

export function enabledSubjects(subjects: SubjectGradeConfig[]): SubjectGradeConfig[] {
  return subjects.filter((s) => s.enabled)
}

export function categoryLabel(c: Category): string {
  return c === 'sa' ? 'Klassenarbeit' : 'kleine Leistung'
}
