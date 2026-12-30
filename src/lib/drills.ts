// Reine Drill-Logik (testbar in Node): Bewertungs-Mapping und die Brücke ins
// bestehende Quiz-/Fehler-Deck-System.

import type { DrillTask, QuizQuestion } from '@/content/schema'

export type DrillRating = 'richtig' | 'teilweise' | 'falsch'

export const RATING_LABEL: Record<DrillRating, string> = {
  richtig: 'Richtig',
  teilweise: 'Teilweise',
  falsch: 'Falsch',
}

/** Nur "richtig" zählt als korrekt — Teilweise und Falsch wandern ins Fehler-Deck. */
export function ratingIsCorrect(r: DrillRating): boolean {
  return r === 'richtig'
}

/** Kompakte Musterlösung für Fehler-Deck-Einträge. */
export function drillAnswerShort(d: DrillTask): string {
  return d.result ?? d.steps[d.steps.length - 1] ?? ''
}

/**
 * Drill als selfcheck-Quizfrage — damit das Fehler-Deck Drill-Aufgaben mit dem
 * vorhandenen QuestionRunner erneut stellen kann (Lösung aufdecken →
 * Gekonnt/Nicht gekonnt, 2× richtig → raus).
 */
export function drillToQuizQuestion(d: DrillTask): QuizQuestion {
  return {
    id: d.id,
    topic: d.topic,
    type: 'selfcheck',
    difficulty: d.difficulty ?? 2,
    question: d.question,
    answer: drillAnswerShort(d),
    tips: d.tips,
    explanation: d.steps.map((s, i) => `${i + 1}. ${s}`).join(' '),
  }
}

/** Anteil gemachter Aufgaben (für Fortschritts-Anzeigen). */
export function drillProgress(
  drills: DrillTask[],
  status: Record<string, unknown>,
): { done: number; total: number } {
  const done = drills.filter((d) => d.id in status).length
  return { done, total: drills.length }
}

/** Erste noch nicht gemachte Aufgabe (Pfad-Reihenfolge der Liste). */
export function nextUndoneDrill(
  drills: DrillTask[],
  status: Record<string, unknown>,
): DrillTask | null {
  return drills.find((d) => !(d.id in status)) ?? null
}
