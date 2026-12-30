// Content-Pack Schema (Typen + Helfer). Die eigentlichen Pack-Daten liegen als
// JSON in src/content/<fach>.json und werden gegen diese Typen + den
// Validator (src/lib/validatePack.ts, getestet in test/) geprüft.

import type { BookCard } from './books/types'

export type CardType = 'classic' | 'cloze'

export interface Flashcard {
  id: string
  topic: string
  type: CardType
  /** classic: Vorderseite */
  front?: string
  /** Rückseite / Erklärung (max. ~3 Sätze) */
  back?: string
  /** cloze: Text mit {{Lücke}} */
  cloze?: string
  hint?: string
}

export type QuizType = 'choice' | 'number' | 'selfcheck'

export interface QuizQuestion {
  id: string
  topic: string
  type: QuizType
  difficulty: 1 | 2 | 3
  question: string
  /** choice: Antwortoptionen */
  options?: string[]
  /** choice: Index der richtigen Option · number: Zielwert · selfcheck: Kurzlösung */
  answer?: number | string
  /** number: erlaubte Abweichung (absolut) */
  tolerance?: number
  /** gestufte Tipps, vor dem Lösen aufdeckbar */
  tips?: string[]
  /** ausführlicher Lösungsweg */
  explanation: string
}

export interface Topic {
  id: string
  name: string
}

// --- Übungsaufgaben -------------------------------------------------------
// Papier-Aufgaben: Aufgabenstellung in der App, gerechnet/geschrieben wird auf
// Papier. Flow: "Hab ich gemacht" → Lösungsweg → Selbstbewertung
// Richtig/Teilweise/Falsch (Teilweise+Falsch → Fehler-Deck).

export interface DrillTask {
  id: string
  topic: string
  /** kurzer Listen-Titel, z. B. "Vulkantypen vergleichen" */
  title: string
  /** vollständige Aufgabenstellung (wird auf Papier bearbeitet) */
  question: string
  /** Schritt-für-Schritt-Lösungsweg, ein Schritt pro Eintrag */
  steps: string[]
  /** kompaktes Endergebnis (optional) */
  result?: string
  /** gestufte Tipps, vor dem Lösen aufdeckbar */
  tips?: string[]
  difficulty?: 1 | 2 | 3
}

// --- Lernpfad ------------------------------------------------------
// Eine Pfad-Lesson nutzt dieselben Kartentypen wie die Buch-Lessons
// (idea/example/binary/quiz/fillgap/recap) — gerendert von der vorhandenen
// LessonPlayer-Engine. `topic` verlinkt auf die Flashcard-/Quiz-Topics.

export interface PathLesson {
  id: string
  title: string
  topic: string
  cards: BookCard[]
}

export interface PathUnit {
  id: string
  title: string
  lessons: PathLesson[]
}

export interface SubjectPath {
  units: PathUnit[]
}

export interface ContentPack {
  subject: string
  name: string
  emoji: string
  active: boolean
  hasSchulaufgaben: boolean
  topics: Topic[]
  flashcards: Flashcard[]
  quiz: QuizQuestion[]
  /** optionaler Lernpfad (Units → Lessons) */
  path?: SubjectPath
  /** optionale Übungsaufgaben (Papier-Training) */
  drills?: DrillTask[]
}

// --- Cloze parsing ----------------------------------------------------------
export interface ClozeSegment {
  text: string
  gap: boolean
}

const CLOZE_RE = /\{\{(.+?)\}\}/g

/** Split a cloze string into text/gap segments for rendering (▢ for gaps). */
export function parseCloze(cloze: string): ClozeSegment[] {
  const segments: ClozeSegment[] = []
  let lastIndex = 0
  let m: RegExpExecArray | null
  CLOZE_RE.lastIndex = 0
  while ((m = CLOZE_RE.exec(cloze)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ text: cloze.slice(lastIndex, m.index), gap: false })
    }
    segments.push({ text: m[1], gap: true })
    lastIndex = m.index + m[0].length
  }
  if (lastIndex < cloze.length) {
    segments.push({ text: cloze.slice(lastIndex), gap: false })
  }
  return segments
}

/** The answer text(s) a cloze card hides (for the back / report). */
export function clozeAnswers(cloze: string): string[] {
  return parseCloze(cloze)
    .filter((s) => s.gap)
    .map((s) => s.text)
}

/** Plain front text shown for any card type (used in session UI). */
export function cardPrompt(card: Flashcard): string {
  if (card.type === 'cloze' && card.cloze) {
    return parseCloze(card.cloze)
      .map((s) => (s.gap ? '▢' : s.text))
      .join('')
  }
  return card.front ?? ''
}
