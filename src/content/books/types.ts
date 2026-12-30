// Buch-Pack-Schema. SVG-Visuals werden per ID auf React-
// Komponenten in books/visuals referenziert (sauberer als Strings im Pack).

export interface IdeaCard {
  type: 'idea'
  text: string
  visual?: string // Visual-Registry-ID
  icon?: string // Emoji-Akzent
}
export interface ExampleCard {
  type: 'example'
  text: string
  visual?: string
  icon?: string
}
export interface BinaryCard {
  type: 'binary'
  question: string
  options: [string, string]
  answer: 0 | 1
  explanation: string
  icon?: string
}
export interface QuizCard {
  type: 'quiz'
  question: string
  options: string[]
  answer: number
  explanation: string
}
export interface FillgapCard {
  type: 'fillgap'
  text: string // enthält ___ als Lücke
  chips: string[]
  answer: number // Index in chips
}
export interface RecapCard {
  type: 'recap'
  points: string[]
}
/** Call-to-action: verlinkt direkt in ein App-Feature (Lern-Guide). */
export interface CtaCard {
  type: 'cta'
  text: string
  label: string
  to: string // App-Route
  icon?: string
}

// --- Interaktive Karten (erst tun, dann erklären) ---------

/** Tap-to-order: Items in die richtige Reihenfolge tippen. `items` stehen in
 *  KORREKTER Reihenfolge; die UI mischt eine Anzeige-Kopie. */
export interface SortCard {
  type: 'sort'
  prompt: string
  items: string[]
  explanation: string
  icon?: string
}

/** Items per Tap in 2–3 Körbe einsortieren. */
export interface ClassifyCard {
  type: 'classify'
  prompt: string
  buckets: string[]
  items: { text: string; bucket: number }[] // bucket = Index in buckets
  explanation: string
  icon?: string
}

/** Gestuftes Problem: Mikro-Schritte, je Hinweis + Sofort-Feedback, nächster
 *  Schritt erst nach gelöstem vorigen. */
export interface StepItem {
  prompt: string
  options: string[]
  answer: number
  hint?: string
  explanation?: string
}
export interface StepsCard {
  type: 'steps'
  intro: string
  steps: StepItem[]
  outro?: string
  icon?: string
}

/** Predict-then-reveal: erst Hypothese festlegen, dann Auflösung (+ Visual). */
export interface PredictCard {
  type: 'predict'
  question: string
  options: string[]
  answer: number
  reveal: string
  visual?: string
  icon?: string
}

/** Regler treibt ein interaktives Visual live; Ziel = Wert im Zielbereich. */
export interface ManipulateCard {
  type: 'manipulate'
  prompt: string
  visual: string // ID in INTERACTIVE_VISUALS
  min: number
  max: number
  step: number
  start: number
  target: { min: number; max: number }
  liveLabel?: string // "{v}" wird durch den aktuellen Wert ersetzt
  explanation: string
  icon?: string
}

export type BookCard =
  | IdeaCard
  | ExampleCard
  | BinaryCard
  | QuizCard
  | FillgapCard
  | RecapCard
  | CtaCard
  | SortCard
  | ClassifyCard
  | StepsCard
  | PredictCard
  | ManipulateCard

export interface Lesson {
  id: string
  title: string
  cards: BookCard[]
}

export interface BookPack {
  slug: string
  title: string
  author: string
  accentColor: string
  tagline: string
  /** kind: 'book' = Bücher-Sektion, 'guide' = Lern-Guide, 'path' = virtuelles Pack eines Fach-Lernpfads */
  kind?: 'book' | 'guide' | 'path'
  lessons: Lesson[]
}
