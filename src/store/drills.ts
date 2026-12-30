import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useActivity } from './activity'
import type { DrillRating } from '@/lib/drills'

export interface DrillStatusEntry {
  rating: DrillRating
  at: number
}

interface DrillStore {
  /** Status je Drill-Aufgabe (Key = Drill-ID). Eintrag vorhanden = gemacht. */
  status: Record<string, DrillStatusEntry>
  setRating: (drillId: string, rating: DrillRating) => void
}

export const useDrills = create<DrillStore>()(
  persist(
    (set) => ({
      status: {},
      setRating: (drillId, rating) => {
        useActivity.getState().mark() // Drills zählen zum Streak
        set((s) => ({ status: { ...s.status, [drillId]: { rating, at: Date.now() } } }))
      },
    }),
    { name: 'sb:drills' },
  ),
)
