// Pure Leitner logic — no zustand, no storage. Safe to unit-test in Node.
import type { Flashcard } from '@/content/schema'

export const BOX_INTERVALS_DAYS = [1, 2, 4, 8, 16] as const
export const NUM_BOXES = 5
export const MS_DAY = 86_400_000

export interface CardState {
  box: number // 1..5
  due: number // due when now >= due
  last: number // last reviewed
}

export function intervalDays(box: number): number {
  return BOX_INTERVALS_DAYS[Math.min(Math.max(box, 1), NUM_BOXES) - 1]
}

/** A card with no state is new → due now (enters Box 1). */
export function isDue(state: CardState | undefined, now: number): boolean {
  return !state || state.due <= now
}

export function boxOf(state: CardState | undefined): number {
  return state?.box ?? 1
}

/** Pure transition: richtig → Box +1, falsch → Box 1; Fälligkeit nach Box-Intervall. */
export function nextState(prev: CardState | undefined, correct: boolean, now: number): CardState {
  const prevBox = prev?.box ?? 1
  const box = correct ? Math.min(prevBox + 1, NUM_BOXES) : 1
  return { box, last: now, due: now + intervalDays(box) * MS_DAY }
}

export function dueCards(
  all: Flashcard[],
  states: Record<string, CardState>,
  now: number,
): Flashcard[] {
  return all.filter((c) => isDue(states[c.id], now))
}

export function dueCount(all: Flashcard[], states: Record<string, CardState>, now: number): number {
  let n = 0
  for (const c of all) if (isDue(states[c.id], now)) n++
  return n
}

/** Cards per box (index 0 = Box 1). New/unseen cards count as Box 1. */
export function boxDistribution(all: Flashcard[], states: Record<string, CardState>): number[] {
  const dist = [0, 0, 0, 0, 0]
  for (const c of all) dist[boxOf(states[c.id]) - 1]++
  return dist
}
