import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  applyQuizResult,
  type ErrorEntry,
  type QuizResultInput,
} from '@/lib/errorDeck'
import { useActivity } from './activity'

export { errorEntries, type ErrorEntry } from '@/lib/errorDeck'

const MS_DAY = 86_400_000
export const HISTORY_DAYS = 14

export interface AnswerLog {
  ts: number
  subject: string
  topic: string
  questionId: string
  correct: boolean
  difficulty: number
}

export interface RecordInput extends QuizResultInput {
  difficulty: number
}

interface QuizStore {
  history: AnswerLog[]
  errorDeck: Record<string, ErrorEntry>
  record: (p: RecordInput) => void
  removeError: (questionId: string) => void
  clearErrors: () => void
}

function prune(history: AnswerLog[], now: number): AnswerLog[] {
  const cutoff = now - HISTORY_DAYS * MS_DAY
  return history.filter((h) => h.ts >= cutoff)
}

export const useQuiz = create<QuizStore>()(
  persist(
    (set) => ({
      history: [],
      errorDeck: {},
      record: (p) => {
        useActivity.getState().mark()
        set((s) => {
          const now = Date.now()
          const history = prune(
            [
              ...s.history,
              {
                ts: now,
                subject: p.subject,
                topic: p.topic,
                questionId: p.questionId,
                correct: p.isCorrect,
                difficulty: p.difficulty,
              },
            ],
            now,
          )
          const errorDeck = applyQuizResult(s.errorDeck, p, now)
          return { history, errorDeck }
        })
      },
      removeError: (questionId) =>
        set((s) => {
          const d = { ...s.errorDeck }
          delete d[questionId]
          return { errorDeck: d }
        }),
      clearErrors: () => set({ errorDeck: {} }),
    }),
    { name: 'sb:quiz' },
  ),
)

// --- Selectors --------------------------------------------------------------
export function recentHistory(history: AnswerLog[], now: number): AnswerLog[] {
  const cutoff = now - HISTORY_DAYS * MS_DAY
  return history.filter((h) => h.ts >= cutoff)
}

/** Correct/total per topic over the recent window (for the report). */
export function topicStats(
  history: AnswerLog[],
  now: number,
): Record<string, { correct: number; total: number; subject: string }> {
  const out: Record<string, { correct: number; total: number; subject: string }> = {}
  for (const h of recentHistory(history, now)) {
    const key = `${h.subject}:${h.topic}`
    if (!out[key]) out[key] = { correct: 0, total: 0, subject: h.subject }
    out[key].total++
    if (h.correct) out[key].correct++
  }
  return out
}
