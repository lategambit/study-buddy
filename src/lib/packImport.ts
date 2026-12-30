import type { ContentPack } from '@/content/schema'
import type { BookPack } from '@/content/books/types'
import { validateSubjectPack, validateBookPack, detectPackType } from './validatePack'
import {
  prepareSubjectImport,
  prepareBookImport,
  subjectSummaryOf,
  exclusiveIds,
  cardIdsOf,
  questionIdsOf,
} from './packMerge'
import {
  getPack,
  subjectPackList,
  getBook,
  getImportRecords,
  setImportRecords,
  type ImportRecord,
  type ImportSummary,
} from '@/content/registry'
import { putImport, deleteImport, allImports } from './db'
import { useLeitner } from '@/store/leitner'
import { useQuiz } from '@/store/quiz'
import { usePath } from '@/store/path'
import { useBooks } from '@/store/books'
import { useDrills } from '@/store/drills'

export interface Analysis {
  ok: boolean
  type: 'subject' | 'book' | 'unknown'
  errors: string[]
  raw: unknown
  /** Anzeige */
  title: string
  isNewSubject?: boolean
  slugCollision?: 'bundled' | 'import' | null
  summary?: ImportSummary
  /** Titel neuer Units (Fach-Pack) für die Vorschau */
  unitTitles?: string[]
}

function importedBookSlugExists(slug: string): boolean {
  return getImportRecords().some((r) => r.type === 'book' && (r.pack as BookPack).slug === slug)
}

/** Parst + validiert ein Pack-JSON und liefert eine menschenlesbare Vorschau. */
export function analyzePack(text: string): Analysis {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch (e) {
    return { ok: false, type: 'unknown', errors: [`Ungültiges JSON: ${(e as Error).message}`], raw: null, title: '' }
  }
  const type = detectPackType(json)
  if (type === 'unknown') {
    return {
      ok: false,
      type,
      errors: [
        'Unbekannter Pack-Typ. Erwartet wird ein Fach-Pack (Feld "subject" plus mindestens eines von topics/flashcards/quiz/path/drills) oder ein Buch-Pack (Feld "slug" plus lessons).',
      ],
      raw: json,
      title: '',
    }
  }

  if (type === 'subject') {
    const pack = json as ContentPack
    const existing = getPack(pack.subject)
    const knownTopics = new Set((existing?.topics ?? []).map((t) => t.id))
    const errors = validateSubjectPack(pack, { knownTopics })
    return {
      ok: errors.length === 0,
      type,
      errors,
      raw: json,
      title: pack.name || pack.subject,
      isNewSubject: !existing,
      summary: subjectSummaryOf(pack),
      unitTitles: (pack.path?.units ?? []).map((u) => u.title),
    }
  }

  const book = json as BookPack
  const errors = validateBookPack(book)
  // Jede vorhandene Slug zählt als Kollision — auch virtuelle pfad-*-Packs,
  // damit ein Import sie nicht in getBook() verschattet.
  const existing = getBook(book.slug)
  let slugCollision: 'bundled' | 'import' | null = null
  if (existing) {
    slugCollision = importedBookSlugExists(book.slug) ? 'import' : 'bundled'
  }
  return {
    ok: errors.length === 0,
    type,
    errors,
    raw: json,
    title: book.title || book.slug,
    slugCollision,
    summary: { topics: 0, flashcards: 0, quiz: 0, units: 0, lessons: book.lessons.length },
  }
}

function newImportId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`
}

export interface CommitOptions {
  fileName?: string
  /** bei Buch-Slug-Kollision mit einem früheren Import: alten ersetzen */
  replaceExistingBook?: boolean
}

export async function commitImport(analysis: Analysis, opts: CommitOptions = {}): Promise<ImportRecord> {
  const id = newImportId()
  if (analysis.type === 'subject') {
    const raw = analysis.raw as ContentPack
    const { pack, owned, summary } = prepareSubjectImport(raw, getPack(raw.subject), id, subjectPackList())
    const rec: ImportRecord = {
      id,
      type: 'subject',
      name: raw.name || raw.subject,
      fileName: opts.fileName,
      importedAt: Date.now(),
      pack,
      owned,
      summary,
    }
    await putImport(rec)
    setImportRecords(await allImports())
    return rec
  }

  // book
  const raw = analysis.raw as BookPack
  let keepSlug = true
  if (analysis.slugCollision === 'import' && opts.replaceExistingBook) {
    const prior = getImportRecords().find((r) => r.type === 'book' && (r.pack as BookPack).slug === raw.slug)
    if (prior) await deleteImportFull(prior.id)
    keepSlug = true
  } else if (analysis.slugCollision) {
    keepSlug = false // Kollision behalten → neuer (suffixter) Slug, nichts überschreiben
  }
  const { pack, owned, summary } = prepareBookImport(raw, id, keepSlug)
  const rec: ImportRecord = {
    id,
    type: 'book',
    name: raw.title || raw.slug,
    fileName: opts.fileName,
    importedAt: Date.now(),
    pack,
    owned,
    summary,
  }
  await putImport(rec)
  setImportRecords(await allImports())
  return rec
}

/** Entfernt den Lern-Fortschritt, der zu einem Import gehört. */
function removeProgressFor(rec: ImportRecord): void {
  const { owned, type } = rec
  if (type === 'subject' && owned.subject) {
    const subject = owned.subject
    const packs = subjectPackList()
    const cardSet = exclusiveIds(owned.cardIds, packs.flatMap(cardIdsOf))
    const quizSet = exclusiveIds([...owned.quizIds, ...(owned.drillIds ?? [])], packs.flatMap(questionIdsOf))
    const lessonSet = new Set(owned.lessonIds)
    const drillSet = new Set((owned.drillIds ?? []).filter((id) => quizSet.has(id)))
    const pfadSlug = `pfad-${subject}`

    useLeitner.setState((s) => {
      const cards = { ...s.cards }
      for (const id of cardSet) delete cards[id]
      return { cards }
    })
    useQuiz.setState((s) => {
      const errorDeck = { ...s.errorDeck }
      for (const id of quizSet) delete errorDeck[id]
      return { errorDeck, history: s.history.filter((h) => !quizSet.has(h.questionId)) }
    })
    useDrills.setState((s) => {
      const status = { ...s.status }
      for (const id of drillSet) delete status[id]
      return { status }
    })
    usePath.setState((s) => {
      const status = { ...s.status }
      for (const lid of lessonSet) delete status[`${subject}:${lid}`]
      return { status }
    })
    useBooks.setState((s) => ({
      completed: s.completed.filter((k) => !(k.startsWith(`${pfadSlug}:`) && lessonSet.has(k.slice(pfadSlug.length + 1)))),
      saved: s.saved.filter((sc) => !(sc.slug === pfadSlug && lessonSet.has(sc.lessonId))),
    }))
  } else if (type === 'book' && owned.bookSlug) {
    const slug = owned.bookSlug
    useBooks.setState((s) => ({
      completed: s.completed.filter((k) => !k.startsWith(`${slug}:`)),
      saved: s.saved.filter((sc) => sc.slug !== slug),
    }))
  }
}

/** Löscht einen Import samt Lern-Fortschritt (ohne Bestätigung — die macht die UI). */
export async function deleteImportFull(id: string): Promise<void> {
  const rec = getImportRecords().find((r) => r.id === id)
  if (rec) removeProgressFor(rec)
  await deleteImport(id)
  setImportRecords(await allImports())
}

/** Beim App-Start: Importe aus IndexedDB in die Registry laden. */
export async function loadImports(): Promise<void> {
  try {
    setImportRecords(await allImports())
  } catch (e) {
    console.error('[import] load failed', e)
  }
}
