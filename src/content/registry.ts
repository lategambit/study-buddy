// Zentrale Content-Registry: merged gebündelte Packs mit zur Laufzeit
// importierten Packs. getPack/getBook lesen immer den gemergten
// Stand; Komponenten abonnieren useContent für Re-Render nach Import/Löschen.

import { create } from 'zustand'
import type { ContentPack, QuizQuestion } from './schema'
import { drillToQuizQuestion } from '@/lib/drills'
import type { BookPack } from './books/types'
import chemie from './chemie.json'
import mathe from './mathe.json'
import englisch from './englisch.json'
import deutsch from './deutsch.json'
import { lernGuide } from './books/lernGuide'
import {
  SUBJECTS,
  getSubject,
  registerRuntimeSubject,
  clearRuntimeSubjects,
  type SubjectMeta,
} from './subjects'

const BUNDLED_SUBJECTS = [chemie, mathe, englisch, deutsch] as unknown as ContentPack[]
const BUNDLED_BOOKS: BookPack[] = [
  lernGuide,
]
const STATIC_KEYS = new Set(SUBJECTS.map((s) => s.key))
const ACCENT_PALETTE = ['#6366f1', '#ec4899', '#14b8a6', '#f97316', '#0ea5e9', '#a855f7', '#84cc16']

export interface ImportSummary {
  topics: number
  flashcards: number
  quiz: number
  units: number
  lessons: number
  /** Übungsaufgaben (optional, ältere Importe haben das Feld nicht) */
  drills?: number
}

export interface ImportOwned {
  subject?: string
  cardIds: string[]
  quizIds: string[]
  lessonIds: string[]
  /** IDs der Übungsaufgaben (optional, ältere Importe haben das Feld nicht) */
  drillIds?: string[]
  bookSlug?: string
}

export interface ImportRecord {
  id: string
  type: 'subject' | 'book'
  name: string
  fileName?: string
  importedAt: number
  pack: ContentPack | BookPack
  owned: ImportOwned
  summary: ImportSummary
}

/** Schlanke Variante für die Verwaltungs-Liste (ohne die schweren Pack-Daten). */
export type ImportMeta = Omit<ImportRecord, 'pack' | 'owned'>

let importRecords: ImportRecord[] = []
let mergedSubjects: Record<string, ContentPack> = Object.create(null)
let mergedBooks: BookPack[] = []

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x))
}

function appendSubject(target: Record<string, ContentPack>, imp: ContentPack): void {
  const ex = target[imp.subject]
  if (!ex) {
    const fresh = clone(imp)
    fresh.active = true
    target[imp.subject] = fresh
    return
  }
  ex.topics = [...ex.topics, ...(imp.topics ?? [])]
  ex.flashcards = [...ex.flashcards, ...(imp.flashcards ?? [])]
  ex.quiz = [...ex.quiz, ...(imp.quiz ?? [])]
  if (imp.path?.units?.length) {
    ex.path = ex.path ? { units: [...ex.path.units, ...imp.path.units] } : { units: [...imp.path.units] }
  }
  if (imp.drills?.length) {
    ex.drills = [...(ex.drills ?? []), ...imp.drills]
  }
}

function pathPacksFor(packs: ContentPack[]): BookPack[] {
  return packs
    .filter((p) => p.path && p.path.units.length)
    .map((p) => ({
      slug: `pfad-${p.subject}`,
      title: `${p.name} — Lernpfad`,
      author: 'Study Buddy',
      accentColor: getSubject(p.subject)?.accent ?? '#6366f1',
      tagline: 'Geführte Lern-Lektionen',
      kind: 'path' as const,
      lessons: p.path!.units.flatMap((u) => u.lessons.map((l) => ({ id: l.id, title: l.title, cards: l.cards }))),
    }))
}

function recompute(): void {
  clearRuntimeSubjects()
  // Ohne Prototyp, sonst gilt ein Fach namens "constructor" als schon vorhanden.
  const subj: Record<string, ContentPack> = Object.create(null)
  for (const p of BUNDLED_SUBJECTS) subj[p.subject] = clone(p)

  const subjectImports = importRecords
    .filter((r) => r.type === 'subject')
    .sort((a, b) => a.importedAt - b.importedAt)
  for (const r of subjectImports) {
    // Ein kaputter Import darf die anderen Inhalte nicht blockieren.
    try {
      appendSubject(subj, r.pack as ContentPack)
    } catch (e) {
      console.error('[import] Pack übersprungen:', r.name, e)
    }
  }

  let pi = 0
  for (const key of Object.keys(subj)) {
    if (!STATIC_KEYS.has(key)) {
      const p = subj[key]
      registerRuntimeSubject({
        key,
        name: p.name,
        emoji: p.emoji || '📚',
        accent: ACCENT_PALETTE[pi++ % ACCENT_PALETTE.length],
        defaultSchulaufgaben: !!p.hasSchulaufgaben,
        active: true,
      })
    }
  }
  mergedSubjects = subj

  const bookImports = importRecords
    .filter((r) => r.type === 'book')
    .sort((a, b) => a.importedAt - b.importedAt)
    .map((r) => r.pack as BookPack)
  mergedBooks = [...BUNDLED_BOOKS, ...bookImports, ...pathPacksFor(Object.values(subj))]
}

recompute() // initial: nur Bundle

interface ContentStore {
  version: number
  imports: ImportMeta[]
}
export const useContent = create<ContentStore>(() => ({ version: 0, imports: [] }))

/** Setzt die Importe (beim App-Start + nach Import/Löschen) und re-rendert. */
export function setImportRecords(records: ImportRecord[]): void {
  importRecords = records
  recompute()
  useContent.setState((s) => ({
    version: s.version + 1,
    imports: records.map(({ pack, owned, ...rest }) => rest).sort((a, b) => b.importedAt - a.importedAt),
  }))
}
export function getImportRecords(): ImportRecord[] {
  return importRecords
}

// --- öffentliche API (ersetzt packs.ts/books index intern) ------------------
export function getPack(subject: string): ContentPack | undefined {
  return mergedSubjects[subject]
}
export function subjectPackList(): ContentPack[] {
  return Object.values(mergedSubjects)
}
export function getBook(slug: string): BookPack | undefined {
  return mergedBooks.find((b) => b.slug === slug)
}
export function bookPackList(): BookPack[] {
  return mergedBooks
}
export function booksSection(): BookPack[] {
  return mergedBooks.filter((b) => (b.kind ?? 'book') === 'book')
}
export function topicName(pack: ContentPack, topicId: string): string {
  return pack.topics.find((t) => t.id === topicId)?.name ?? topicId
}
export function allQuizById(): Record<string, QuizQuestion> {
  const out: Record<string, QuizQuestion> = Object.create(null)
  for (const p of Object.values(mergedSubjects)) {
    for (const q of p.quiz) out[q.id] = q
    // Drills als selfcheck-Fragen — so kann das Fehler-Deck sie erneut stellen.
    for (const d of p.drills ?? []) out[d.id] = drillToQuizQuestion(d)
  }
  return out
}
/** Alle Fächer mit (gemergtem) aktivem Pack — inkl. importierter Fächer. */
export function activeSubjects(): SubjectMeta[] {
  return Object.keys(mergedSubjects)
    .map((k) => getSubject(k))
    .filter((m): m is SubjectMeta => !!m)
}
