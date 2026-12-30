import type { QuizQuestion } from '@/content/schema'

export interface AdaptiveState {
  difficulty: number // current target 1..3
  correctStreak: number
  wrongStreak: number
}

export function initAdaptive(start = 1): AdaptiveState {
  return { difficulty: start, correctStreak: 0, wrongStreak: 0 }
}

/** 2 richtig in Folge → schwerer, 2 falsch in Folge → leichter (Streak danach reset). */
export function applyResult(s: AdaptiveState, correct: boolean): AdaptiveState {
  let { difficulty, correctStreak, wrongStreak } = s
  if (correct) {
    correctStreak += 1
    wrongStreak = 0
    if (correctStreak >= 2) {
      difficulty = Math.min(difficulty + 1, 3)
      correctStreak = 0
    }
  } else {
    wrongStreak += 1
    correctStreak = 0
    if (wrongStreak >= 2) {
      difficulty = Math.max(difficulty - 1, 1)
      wrongStreak = 0
    }
  }
  return { difficulty, correctStreak, wrongStreak }
}

/** Pick the not-yet-asked question closest to the target difficulty.
 *  Pass a pre-shuffled pool so ties resolve randomly. */
export function pickQuestion(
  pool: QuizQuestion[],
  target: number,
  askedIds: Set<string>,
): QuizQuestion | null {
  const remaining = pool.filter((q) => !askedIds.has(q.id))
  if (remaining.length === 0) return null
  remaining.sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target))
  return remaining[0]
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Check a numeric answer within tolerance. */
export function checkNumber(input: number, answer: number, tolerance = 0): boolean {
  return Math.abs(input - answer) <= tolerance + 1e-9
}
