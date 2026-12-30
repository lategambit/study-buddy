import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useActivity } from './activity'

export interface SavedCard {
  slug: string
  lessonId: string
  index: number
  savedAt: number
}

export function cardKey(slug: string, lessonId: string, index: number): string {
  return `${slug}:${lessonId}:${index}`
}
export function lessonKey(slug: string, lessonId: string): string {
  return `${slug}:${lessonId}`
}

interface BooksStore {
  saved: SavedCard[]
  completed: string[] // lessonKey list
  toggleSave: (c: Omit<SavedCard, 'savedAt'>) => void
  completeLesson: (slug: string, lessonId: string) => void
}

export const useBooks = create<BooksStore>()(
  persist(
    (set) => ({
      saved: [],
      completed: [],
      toggleSave: (c) =>
        set((s) => {
          const k = cardKey(c.slug, c.lessonId, c.index)
          const exists = s.saved.some((x) => cardKey(x.slug, x.lessonId, x.index) === k)
          return {
            saved: exists
              ? s.saved.filter((x) => cardKey(x.slug, x.lessonId, x.index) !== k)
              : [...s.saved, { ...c, savedAt: Date.now() }],
          }
        }),
      completeLesson: (slug, lessonId) => {
        useActivity.getState().mark()
        set((s) => {
          const k = lessonKey(slug, lessonId)
          return s.completed.includes(k) ? s : { completed: [...s.completed, k] }
        })
      },
    }),
    { name: 'sb:books' },
  ),
)

export function isCardSaved(saved: SavedCard[], slug: string, lessonId: string, index: number): boolean {
  const k = cardKey(slug, lessonId, index)
  return saved.some((x) => cardKey(x.slug, x.lessonId, x.index) === k)
}

export function recentSaved(saved: SavedCard[], limit = 5): SavedCard[] {
  return [...saved].sort((a, b) => b.savedAt - a.savedAt).slice(0, limit)
}

export function lessonProgress(completed: string[], slug: string, lessonIds: string[]): number {
  if (lessonIds.length === 0) return 0
  const done = lessonIds.filter((id) => completed.includes(lessonKey(slug, id))).length
  return done / lessonIds.length
}
