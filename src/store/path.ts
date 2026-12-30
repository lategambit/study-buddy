import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ContentPack, PathLesson, PathUnit } from '@/content/schema'

// Lernpfad-Fortschritt. Soft-Lock: eine Lesson ist freigeschaltet, wenn alle
// davor einen Status haben (done ODER skipped) — Überspringen ist immer
// möglich, übersprungene Stationen bleiben als "offen" markiert.

export type LessonStatus = 'done' | 'skipped'

export function statusKey(subject: string, lessonId: string): string {
  return `${subject}:${lessonId}`
}

interface PathStore {
  status: Record<string, LessonStatus>
  /** zuletzt aktives Pfad-Fach (für die "Weiter lernen"-Karte im Heute-Tab) */
  lastSubject: string | null
  markDone: (subject: string, lessonId: string) => void
  markSkipped: (subject: string, lessonId: string) => void
  touch: (subject: string) => void
}

export const usePath = create<PathStore>()(
  persist(
    (set) => ({
      status: {},
      lastSubject: null,
      markDone: (subject, lessonId) =>
        set((s) => ({
          status: { ...s.status, [statusKey(subject, lessonId)]: 'done' },
          lastSubject: subject,
        })),
      markSkipped: (subject, lessonId) =>
        set((s) => {
          const k = statusKey(subject, lessonId)
          if (s.status[k] === 'done') return s // fertige Lessons nie zurückstufen
          return { status: { ...s.status, [k]: 'skipped' }, lastSubject: subject }
        }),
      touch: (subject) => set({ lastSubject: subject }),
    }),
    { name: 'sb:path' },
  ),
)

// --- Selektoren (rein) --------------------------------------------------------

export interface FlatEntry {
  lesson: PathLesson
  unit: PathUnit
  index: number // Position im flachen Pfad
}

export function flatLessons(pack: ContentPack): FlatEntry[] {
  if (!pack.path) return []
  const out: FlatEntry[] = []
  for (const unit of pack.path.units) {
    for (const lesson of unit.lessons) {
      out.push({ lesson, unit, index: out.length })
    }
  }
  return out
}

export function lessonStatus(
  status: Record<string, LessonStatus>,
  subject: string,
  lessonId: string,
): LessonStatus | undefined {
  return status[statusKey(subject, lessonId)]
}

/** Freigeschaltet, wenn alle vorherigen Lessons einen Status haben. */
export function isUnlocked(
  flat: FlatEntry[],
  status: Record<string, LessonStatus>,
  subject: string,
  index: number,
): boolean {
  for (let i = 0; i < index; i++) {
    if (!status[statusKey(subject, flat[i].lesson.id)]) return false
  }
  return true
}

/** Nächste offene Lesson: erste ohne Status, sonst erste übersprungene. */
export function nextOpenLesson(
  pack: ContentPack,
  status: Record<string, LessonStatus>,
): FlatEntry | null {
  const flat = flatLessons(pack)
  return (
    flat.find((f) => !status[statusKey(pack.subject, f.lesson.id)]) ??
    flat.find((f) => status[statusKey(pack.subject, f.lesson.id)] === 'skipped') ??
    null
  )
}

/** Anteil abgeschlossener Lessons (für Fortschritts-Anzeigen). */
export function pathProgress(pack: ContentPack, status: Record<string, LessonStatus>): number {
  const flat = flatLessons(pack)
  if (flat.length === 0) return 0
  const done = flat.filter((f) => status[statusKey(pack.subject, f.lesson.id)] === 'done').length
  return done / flat.length
}
