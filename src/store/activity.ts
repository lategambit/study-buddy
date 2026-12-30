import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { todayISO } from './planner'

// Aktivitäts-/Streak-Tracking: jeder Lern-Tag (Karten, Quiz, Lesson, Fokus)
// markiert den heutigen Tag. Streak = aufeinanderfolgende aktive Tage.
interface ActivityStore {
  days: string[]
  mark: () => void
}

export const useActivity = create<ActivityStore>()(
  persist(
    (set) => ({
      days: [],
      mark: () =>
        set((s) => {
          const d = todayISO()
          return s.days.includes(d) ? s : { days: [...s.days, d] }
        }),
    }),
    { name: 'sb:activity' },
  ),
)

function isoOffset(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Aufeinanderfolgende aktive Tage bis heute (Kulanz bis Mitternacht). */
export function computeStreak(days: string[]): number {
  const set = new Set(days)
  let streak = 0
  let offset = 0
  if (!set.has(isoOffset(0))) offset = 1 // heute noch nicht aktiv → ab gestern zählen
  while (set.has(isoOffset(offset))) {
    streak++
    offset++
  }
  return streak
}
