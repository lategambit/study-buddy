import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type CardState, nextState } from '@/lib/leitnerCore'
import { useActivity } from './activity'

export {
  BOX_INTERVALS_DAYS,
  NUM_BOXES,
  intervalDays,
  isDue,
  boxOf,
  nextState,
  dueCards,
  dueCount,
  boxDistribution,
  type CardState,
} from '@/lib/leitnerCore'

interface LeitnerStore {
  cards: Record<string, CardState>
  grade: (cardId: string, correct: boolean) => void
  resetCard: (cardId: string) => void
  resetAll: () => void
}

export const useLeitner = create<LeitnerStore>()(
  persist(
    (set) => ({
      cards: {},
      grade: (cardId, correct) => {
        useActivity.getState().mark()
        set((s) => ({
          cards: { ...s.cards, [cardId]: nextState(s.cards[cardId], correct, Date.now()) },
        }))
      },
      resetCard: (cardId) =>
        set((s) => {
          const next = { ...s.cards }
          delete next[cardId]
          return { cards: next }
        }),
      resetAll: () => set({ cards: {} }),
    }),
    { name: 'sb:leitner' },
  ),
)
