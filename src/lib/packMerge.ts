// Reine Merge-/Suffix-Logik für den Pack-Import (keine Store-/DB-Imports →
// in Node testbar). Kollidierende IDs bekommen einen Suffix ~imp<token>;
// nichts wird überschrieben. Intra-Pack-Referenzen (Topic) werden mitgezogen.
// '~' statt '#': IDs landen in Routen (/pfad/<lessonId>) — '#' würde dort als
// URL-Fragment interpretiert und den Param abschneiden; '~' ist unreserved.

import type { ContentPack } from '@/content/schema'
import type { BookPack } from '@/content/books/types'
import type { ImportOwned, ImportSummary } from '@/content/registry'

export interface PreparedSubject {
  pack: ContentPack
  owned: ImportOwned
  summary: ImportSummary
}
export interface PreparedBook {
  pack: BookPack
  owned: ImportOwned
  summary: ImportSummary
}

export const cardIdsOf = (p: ContentPack): string[] => (p.flashcards ?? []).map((c) => c.id)
export const questionIdsOf = (p: ContentPack): string[] => [...(p.quiz ?? []), ...(p.drills ?? [])].map((x) => x.id)

/** IDs, die nur einmal vergeben sind. Beim Löschen eines Imports bleibt der
 *  Lernstand zu IDs erhalten, die ein anderes Pack ebenfalls benutzt. */
export function exclusiveIds(ids: string[], used: string[]): Set<string> {
  const count = new Map<string, number>()
  for (const id of used) count.set(id, (count.get(id) ?? 0) + 1)
  return new Set(ids.filter((id) => (count.get(id) ?? 0) <= 1))
}

export function prepareSubjectImport(
  imp: ContentPack,
  existing: ContentPack | undefined,
  token: string,
  /** Alle vorhandenen Fächer: Lernstand wird nur nach ID gespeichert, nicht nach Fach. */
  allPacks: ContentPack[] = existing ? [existing] : [],
): PreparedSubject {
  const sfx = (id: string) => `${id}~imp${token}`
  const exTopics = new Set((existing?.topics ?? []).map((t) => t.id))
  const exCards = new Set(allPacks.flatMap(cardIdsOf))
  // Quiz und Übungsaufgaben teilen sich das Fehler-Deck, also auch die IDs.
  const exQuestions = new Set(allPacks.flatMap(questionIdsOf))
  const exUnits = new Set((existing?.path?.units ?? []).map((u) => u.id))
  const exLessons = new Set((existing?.path?.units ?? []).flatMap((u) => u.lessons.map((l) => l.id)))

  const topicRemap: Record<string, string> = Object.create(null)
  const topics = (imp.topics ?? []).map((t) => {
    const id = exTopics.has(t.id) ? sfx(t.id) : t.id
    if (id !== t.id) topicRemap[t.id] = id
    return { ...t, id }
  })
  const rt = (tid: string) => topicRemap[tid] ?? tid

  const cardIds: string[] = []
  const flashcards = (imp.flashcards ?? []).map((c) => {
    const id = exCards.has(c.id) ? sfx(c.id) : c.id
    cardIds.push(id)
    return { ...c, id, topic: rt(c.topic) }
  })

  const quizIds: string[] = []
  const quiz = (imp.quiz ?? []).map((q) => {
    const id = exQuestions.has(q.id) ? sfx(q.id) : q.id
    quizIds.push(id)
    return { ...q, id, topic: rt(q.topic) }
  })

  const lessonIds: string[] = []
  let path: ContentPack['path'] | undefined
  if (imp.path?.units?.length) {
    path = {
      units: imp.path.units.map((u) => ({
        id: exUnits.has(u.id) ? sfx(u.id) : u.id,
        title: u.title,
        lessons: u.lessons.map((l) => {
          const id = exLessons.has(l.id) ? sfx(l.id) : l.id
          lessonIds.push(id)
          return { ...l, id, topic: rt(l.topic) }
        }),
      })),
    }
  }

  const drillIds: string[] = []
  const drills = (imp.drills ?? []).map((d) => {
    const id = exQuestions.has(d.id) ? sfx(d.id) : d.id
    drillIds.push(id)
    return { ...d, id, topic: rt(d.topic) }
  })

  const pack: ContentPack = {
    subject: imp.subject,
    name: imp.name,
    emoji: imp.emoji,
    active: true,
    hasSchulaufgaben: !!imp.hasSchulaufgaben,
    topics,
    flashcards,
    quiz,
    ...(path ? { path } : {}),
    ...(drills.length ? { drills } : {}),
  }
  const owned: ImportOwned = { subject: imp.subject, cardIds, quizIds, lessonIds, drillIds }
  const summary: ImportSummary = {
    topics: topics.length,
    flashcards: flashcards.length,
    quiz: quiz.length,
    units: path?.units.length ?? 0,
    lessons: lessonIds.length,
    drills: drills.length,
  }
  return { pack, owned, summary }
}

export function prepareBookImport(book: BookPack, token: string, keepSlug: boolean): PreparedBook {
  const slug = keepSlug ? book.slug : `${book.slug}~imp${token}`
  const pack: BookPack = { ...book, slug, kind: 'book' }
  const lessonIds = book.lessons.map((l) => l.id)
  const owned: ImportOwned = { cardIds: [], quizIds: [], lessonIds, bookSlug: slug }
  const summary: ImportSummary = {
    topics: 0,
    flashcards: 0,
    quiz: 0,
    units: 0, // Bücher haben Lessons, keine Units
    lessons: book.lessons.length,
  }
  return { pack, owned, summary }
}

/** Vorschau-Zähler für ein noch nicht importiertes Fach-Pack-JSON. */
export function subjectSummaryOf(json: ContentPack): ImportSummary {
  return {
    topics: (json.topics ?? []).length,
    flashcards: (json.flashcards ?? []).length,
    quiz: (json.quiz ?? []).length,
    units: (json.path?.units ?? []).length,
    lessons: (json.path?.units ?? []).reduce((n, u) => n + u.lessons.length, 0),
    drills: (json.drills ?? []).length,
  }
}
