// Pure error-deck reducer — no zustand, no storage. Unit-testable in Node.

export interface ErrorEntry {
  questionId: string
  subject: string
  topic: string
  question: string
  given: string
  correct: string
  addedAt: number
  streak: number // consecutive correct answers since last miss
}

export interface QuizResultInput {
  questionId: string
  subject: string
  topic: string
  question: string
  given: string
  correct: string
  isCorrect: boolean
}

/**
 * Falsche Aufgabe → rein (streak 0). Richtig + bereits im Deck → streak +1;
 * bei 2 in Folge fliegt sie raus. Falsch setzt streak zurück.
 */
export function applyQuizResult(
  deck: Record<string, ErrorEntry>,
  input: QuizResultInput,
  now: number,
): Record<string, ErrorEntry> {
  const next = { ...deck }
  const existing = next[input.questionId]
  if (input.isCorrect) {
    if (existing) {
      const streak = existing.streak + 1
      if (streak >= 2) delete next[input.questionId]
      else next[input.questionId] = { ...existing, streak }
    }
  } else {
    next[input.questionId] = {
      questionId: input.questionId,
      subject: input.subject,
      topic: input.topic,
      question: input.question,
      given: input.given,
      correct: input.correct,
      addedAt: existing?.addedAt ?? now,
      streak: 0,
    }
  }
  return next
}

export function errorEntries(deck: Record<string, ErrorEntry>): ErrorEntry[] {
  return Object.values(deck).sort((a, b) => a.addedAt - b.addedAt)
}
