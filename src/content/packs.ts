import type { Flashcard, QuizQuestion } from './schema'
import { getPack } from './registry'

// Öffentliche API delegiert an die Content-Registry (Bundle + Importe gemergt).
export {
  getPack,
  topicName,
  allQuizById,
  subjectPackList,
  activeSubjects,
} from './registry'

export function flashcardsForSubject(subject: string): Flashcard[] {
  return getPack(subject)?.flashcards ?? []
}

export function quizForSubject(subject: string): QuizQuestion[] {
  return getPack(subject)?.quiz ?? []
}
