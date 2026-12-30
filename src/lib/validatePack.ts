// Geteilter, framework-freier Validator für Content-Packs (Fach + Buch).
// Wird vom Laufzeit-Importer UND von der Test-Suite (via tsx) genutzt.
// Fehlermeldungen sind menschenlesbar (deutsch) und nennen Position/Feld.

export const MIN_FLASHCARDS = 15
export const MIN_QUIZ = 8
export const MIN_CLOZE_FRACTION = 1 / 3
export const PATH_MIN_CARDS = 15
export const PATH_MAX_CARDS = 25
export const PATH_MAX_INFO_RUN = 3

const CARD_TYPES = new Set(['classic', 'cloze'])
const CLOZE_RE = /\{\{.+?\}\}/
// subject/slug landen in URLs (/lernen/<subject>) → nur klein + Ziffern + '-'.
const KEY_RE = /^[a-z0-9][a-z0-9-]*$/
// Alle IDs landen in Routen, Query-Params und Storage-Keys ('subject:lesson')
// → sicheres Zeichenset, kein ':', '#', kein Leerzeichen.
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const ID_HINT = 'darf nur Buchstaben/Zahlen sowie . _ - enthalten (kein Leerzeichen, kein #) und kein reservierter Name wie "constructor" sein.'
const INTERACTIVE_TYPES = ['sort', 'classify', 'steps', 'predict', 'manipulate']
const PATH_CARD_TYPES = new Set(['idea', 'example', 'binary', 'quiz', 'fillgap', 'recap', ...INTERACTIVE_TYPES])
const BOOK_CARD_TYPES = new Set(['idea', 'example', 'binary', 'quiz', 'fillgap', 'recap', 'cta', ...INTERACTIVE_TYPES])
const PATH_INFO_TYPES = new Set(['idea', 'example', 'recap'])

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any
type Push = (msg: string) => void

/** Erlaubte Zeichen und kein Name wie "constructor", den jedes JS-Objekt schon kennt. */
function isSafeId(id: string): boolean {
  return ID_RE.test(id) && !(id in {})
}

function isStr(x: unknown): x is string {
  return typeof x === 'string' && x.length > 0
}

export interface ValidateSubjectOptions {
  /** Bundle-Packs: Mindestmengen (≥15 Karten, ≥8 Quiz, ≥1/3 Cloze) erzwingen */
  requireMinimums?: boolean
  /** Import: Themen, die im Ziel-Fach bereits existieren (für Topic-Referenzen) */
  knownTopics?: Set<string>
}

function validateLessonCard(c: Json, push: Push, label: string, allowCta: boolean): void {
  if (!c || typeof c !== 'object') {
    push(`${label}: keine gültige Karte.`)
    return
  }
  const types = allowCta ? BOOK_CARD_TYPES : PATH_CARD_TYPES
  if (!types.has(c.type)) {
    push(`${label}: unbekannter Kartentyp "${c.type}".`)
    return
  }
  switch (c.type) {
    case 'idea':
    case 'example':
      if (!isStr(c.text)) push(`${label}: braucht das Feld "text".`)
      if (c.visual != null && typeof c.visual !== 'string')
        push(`${label}: "visual" muss eine Visual-ID (Text) sein.`)
      break
    case 'binary':
      if (!isStr(c.question)) push(`${label}: braucht "question".`)
      if (!Array.isArray(c.options) || c.options.length !== 2)
        push(`${label}: binary braucht genau 2 "options".`)
      if (c.answer !== 0 && c.answer !== 1) push(`${label}: binary "answer" muss 0 oder 1 sein.`)
      if (!isStr(c.explanation)) push(`${label}: braucht "explanation".`)
      break
    case 'quiz':
      if (!isStr(c.question)) push(`${label}: braucht "question".`)
      if (!Array.isArray(c.options) || c.options.length < 2)
        push(`${label}: quiz braucht mindestens 2 "options".`)
      else if (typeof c.answer !== 'number' || c.answer < 0 || c.answer >= c.options.length)
        push(`${label}: quiz "answer" zeigt auf keine gültige Option.`)
      if (!isStr(c.explanation)) push(`${label}: braucht "explanation".`)
      break
    case 'fillgap':
      if (!isStr(c.text) || !c.text.includes('___'))
        push(`${label}: fillgap "text" braucht eine ___ Lücke.`)
      if (!Array.isArray(c.chips) || c.chips.length < 2)
        push(`${label}: fillgap braucht mindestens 2 "chips".`)
      else if (typeof c.answer !== 'number' || c.answer < 0 || c.answer >= c.chips.length)
        push(`${label}: fillgap "answer" zeigt auf keinen Chip.`)
      break
    case 'recap':
      if (!Array.isArray(c.points) || c.points.length === 0) push(`${label}: recap braucht "points".`)
      break
    case 'cta':
      if (!isStr(c.text)) push(`${label}: cta braucht "text".`)
      if (!isStr(c.label)) push(`${label}: cta braucht "label".`)
      if (!isStr(c.to)) push(`${label}: cta braucht "to" (App-Route).`)
      break
    case 'sort':
      if (!isStr(c.prompt)) push(`${label}: sort braucht "prompt".`)
      if (!Array.isArray(c.items) || c.items.length < 2 || !c.items.every(isStr))
        push(`${label}: sort braucht mindestens 2 "items" (Texte, in korrekter Reihenfolge).`)
      if (!isStr(c.explanation)) push(`${label}: sort braucht "explanation".`)
      break
    case 'classify': {
      if (!isStr(c.prompt)) push(`${label}: classify braucht "prompt".`)
      const nB = Array.isArray(c.buckets) ? c.buckets.length : 0
      if (nB < 2 || nB > 3 || !c.buckets.every(isStr))
        push(`${label}: classify braucht 2–3 "buckets" (Texte).`)
      if (!Array.isArray(c.items) || c.items.length < 2) push(`${label}: classify braucht mindestens 2 "items".`)
      else
        c.items.forEach((it: Json, ii: number) => {
          if (!it || !isStr(it.text)) push(`${label}: classify item #${ii + 1} braucht "text".`)
          if (typeof it?.bucket !== 'number' || it.bucket < 0 || it.bucket >= nB)
            push(`${label}: classify item #${ii + 1} "bucket" zeigt auf keinen Korb.`)
        })
      if (!isStr(c.explanation)) push(`${label}: classify braucht "explanation".`)
      break
    }
    case 'steps':
      if (!isStr(c.intro)) push(`${label}: steps braucht "intro".`)
      if (!Array.isArray(c.steps) || c.steps.length === 0) push(`${label}: steps braucht eine nicht-leere "steps"-Liste.`)
      else
        c.steps.forEach((st: Json, si: number) => {
          if (!st || !isStr(st.prompt)) push(`${label}: Schritt #${si + 1} braucht "prompt".`)
          if (!Array.isArray(st?.options) || st.options.length < 2) push(`${label}: Schritt #${si + 1} braucht ≥2 "options".`)
          else if (typeof st.answer !== 'number' || st.answer < 0 || st.answer >= st.options.length)
            push(`${label}: Schritt #${si + 1} "answer" zeigt auf keine Option.`)
        })
      break
    case 'predict':
      if (!isStr(c.question)) push(`${label}: predict braucht "question".`)
      if (!Array.isArray(c.options) || c.options.length < 2) push(`${label}: predict braucht ≥2 "options".`)
      else if (typeof c.answer !== 'number' || c.answer < 0 || c.answer >= c.options.length)
        push(`${label}: predict "answer" zeigt auf keine Option.`)
      if (!isStr(c.reveal)) push(`${label}: predict braucht "reveal".`)
      if (c.visual != null && typeof c.visual !== 'string') push(`${label}: "visual" muss eine Visual-ID (Text) sein.`)
      break
    case 'manipulate':
      if (!isStr(c.prompt)) push(`${label}: manipulate braucht "prompt".`)
      if (!isStr(c.visual)) push(`${label}: manipulate braucht "visual" (interaktive Visual-ID).`)
      for (const k of ['min', 'max', 'step', 'start']) if (typeof c[k] !== 'number') push(`${label}: manipulate "${k}" muss eine Zahl sein.`)
      if (!c.target || typeof c.target.min !== 'number' || typeof c.target.max !== 'number')
        push(`${label}: manipulate "target" braucht {min, max} (Zahlen).`)
      if (!isStr(c.explanation)) push(`${label}: manipulate braucht "explanation".`)
      break
  }
}

function validatePath(path: Json, topicIds: Set<string>, push: Push): void {
  if (path == null) return
  if (typeof path !== 'object' || !Array.isArray(path.units) || path.units.length === 0) {
    push('"path.units" muss eine nicht-leere Liste sein.')
    return
  }
  const unitIds = new Set<string>()
  const lessonIds = new Set<string>()
  path.units.forEach((u: Json, ui: number) => {
    const uAt = `Lernpfad-Unit #${ui + 1}${isStr(u?.title) ? ` "${u.title}"` : ''}`
    if (!isStr(u?.id) || !isStr(u?.title)) {
      push(`${uAt}: braucht "id" und "title".`)
      return
    }
    if (unitIds.has(u.id)) push(`${uAt}: doppelte id "${u.id}".`)
    if (!isSafeId(u.id)) push(`${uAt}: id ${ID_HINT}`)
    unitIds.add(u.id)
    if (!Array.isArray(u.lessons) || u.lessons.length === 0) {
      push(`${uAt}: braucht eine nicht-leere "lessons"-Liste.`)
      return
    }
    u.lessons.forEach((l: Json, li: number) => {
      const lAt = `Lesson #${li + 1} in "${u.title}"${isStr(l?.title) ? ` ("${l.title}")` : ''}`
      if (!isStr(l?.id)) push(`${lAt}: braucht "id".`)
      else if (lessonIds.has(l.id)) push(`${lAt}: doppelte id "${l.id}".`)
      else lessonIds.add(l.id)
      if (isStr(l?.id) && !isSafeId(l.id)) push(`${lAt}: id ${ID_HINT}`)
      if (!isStr(l?.title)) push(`${lAt}: braucht "title".`)
      if (!isStr(l?.topic) || !topicIds.has(l.topic)) push(`${lAt}: unbekanntes Thema "${l?.topic}".`)
      if (!Array.isArray(l?.cards)) {
        push(`${lAt}: "cards" muss eine Liste sein.`)
        return
      }
      if (l.cards.length < PATH_MIN_CARDS || l.cards.length > PATH_MAX_CARDS)
        push(`${lAt}: ${l.cards.length} Karten (erlaubt sind ${PATH_MIN_CARDS}-${PATH_MAX_CARDS}).`)
      let infoRun = 0
      l.cards.forEach((c: Json, ci: number) => {
        validateLessonCard(c, push, `${lAt} · Karte #${ci + 1}`, false)
        if (c && PATH_INFO_TYPES.has(c.type)) {
          infoRun++
          if (infoRun === PATH_MAX_INFO_RUN + 1)
            push(`${lAt}: mehr als ${PATH_MAX_INFO_RUN} Info-Karten ohne Zwischenfrage (um Karte #${ci + 1}).`)
        } else {
          infoRun = 0
        }
      })
    })
  })
}

export function validateSubjectPack(pack: Json, opts: ValidateSubjectOptions = {}): string[] {
  const E: string[] = []
  const push: Push = (m) => E.push(m)

  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    push('Das Pack ist kein Objekt.')
    return E
  }
  for (const k of ['subject', 'name', 'emoji']) if (!isStr(pack[k])) push(`Pflichtfeld "${k}" fehlt oder ist leer.`)
  if (isStr(pack.subject) && (!KEY_RE.test(pack.subject) || pack.subject in {}))
    push('"subject" muss klein-mit-bindestrich sein (nur a-z, 0-9, -), z. B. "geografie".')
  if (pack.hasSchulaufgaben != null && typeof pack.hasSchulaufgaben !== 'boolean')
    push('"hasSchulaufgaben" muss true oder false sein.')

  if (pack.topics != null && !Array.isArray(pack.topics)) push('"topics" muss eine Liste sein.')
  if (pack.flashcards != null && !Array.isArray(pack.flashcards)) push('"flashcards" muss eine Liste sein.')
  if (pack.quiz != null && !Array.isArray(pack.quiz)) push('"quiz" muss eine Liste sein.')
  if (E.length) return E

  const topics: Json[] = Array.isArray(pack.topics) ? pack.topics : []
  const flashcards: Json[] = Array.isArray(pack.flashcards) ? pack.flashcards : []
  const quiz: Json[] = Array.isArray(pack.quiz) ? pack.quiz : []

  const topicIds = new Set<string>(opts.knownTopics ?? [])
  const localTopicIds = new Set<string>()
  topics.forEach((t, i) => {
    if (!t || !isStr(t.id) || !isStr(t.name)) {
      push(`Thema #${i + 1}: braucht "id" und "name".`)
      return
    }
    if (localTopicIds.has(t.id)) push(`Thema "${t.id}": doppelte id.`)
    if (!isSafeId(t.id)) push(`Thema "${t.id}": id ${ID_HINT}`)
    localTopicIds.add(t.id)
    topicIds.add(t.id)
  })

  const cardIds = new Set<string>()
  let cloze = 0
  flashcards.forEach((c, i) => {
    const at = `Karteikarte #${i + 1}${isStr(c?.id) ? ` (${c.id})` : ''}`
    if (!isStr(c?.id)) push(`${at}: braucht eine "id".`)
    else if (cardIds.has(c.id)) push(`${at}: doppelte id.`)
    else cardIds.add(c.id)
    if (isStr(c?.id) && !isSafeId(c.id)) push(`${at}: id ${ID_HINT}`)
    if (!isStr(c?.topic) || !topicIds.has(c.topic)) push(`${at}: unbekanntes Thema "${c?.topic}".`)
    if (!CARD_TYPES.has(c?.type)) push(`${at}: "type" muss "classic" oder "cloze" sein.`)
    else if (c.type === 'classic') {
      if (!isStr(c.front)) push(`${at}: classic-Karte braucht "front".`)
      if (!isStr(c.back)) push(`${at}: classic-Karte braucht "back".`)
    } else {
      cloze++
      if (!isStr(c.cloze) || !CLOZE_RE.test(c.cloze))
        push(`${at}: cloze-Karte braucht "cloze" mit einer {{Lücke}}.`)
    }
  })

  const quizIds = new Set<string>()
  quiz.forEach((q, i) => {
    const at = `Quiz-Aufgabe #${i + 1}${isStr(q?.id) ? ` (${q.id})` : ''}`
    if (!isStr(q?.id)) push(`${at}: braucht eine "id".`)
    else if (quizIds.has(q.id)) push(`${at}: doppelte id.`)
    else quizIds.add(q.id)
    if (isStr(q?.id) && !isSafeId(q.id)) push(`${at}: id ${ID_HINT}`)
    if (!isStr(q?.topic) || !topicIds.has(q.topic)) push(`${at}: unbekanntes Thema "${q?.topic}".`)
    if (![1, 2, 3].includes(q?.difficulty)) push(`${at}: "difficulty" muss 1, 2 oder 3 sein.`)
    if (!isStr(q?.question)) push(`${at}: braucht "question".`)
    if (!isStr(q?.explanation)) push(`${at}: braucht "explanation".`)
    if (q?.type === 'choice') {
      if (!Array.isArray(q.options) || q.options.length < 2) push(`${at}: choice braucht mindestens 2 "options".`)
      else if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length)
        push(`${at}: "answer" zeigt auf keine gültige Option.`)
    } else if (q?.type === 'number') {
      if (typeof q.answer !== 'number') push(`${at}: number-Aufgabe braucht eine Zahl als "answer".`)
      if (q.tolerance != null && typeof q.tolerance !== 'number') push(`${at}: "tolerance" muss eine Zahl sein.`)
    } else if (q?.type === 'selfcheck') {
      if (!isStr(q.answer)) push(`${at}: selfcheck braucht "answer" (Musterlösung als Text).`)
    } else {
      push(`${at}: "type" muss "choice", "number" oder "selfcheck" sein.`)
    }
    if (q?.tips != null && !Array.isArray(q.tips)) push(`${at}: "tips" muss eine Liste sein.`)
  })

  // --- Übungsaufgaben (optional) ---
  if (pack.drills != null && !Array.isArray(pack.drills)) push('"drills" muss eine Liste sein.')
  const drills: Json[] = Array.isArray(pack.drills) ? pack.drills : []
  const drillIds = new Set<string>()
  drills.forEach((d, i) => {
    const at = `Drill-Aufgabe #${i + 1}${isStr(d?.id) ? ` (${d.id})` : ''}`
    if (!isStr(d?.id)) push(`${at}: braucht eine "id".`)
    else if (drillIds.has(d.id)) push(`${at}: doppelte id.`)
    else drillIds.add(d.id)
    if (isStr(d?.id) && !isSafeId(d.id)) push(`${at}: id ${ID_HINT}`)
    if (!isStr(d?.topic) || !topicIds.has(d.topic)) push(`${at}: unbekanntes Thema "${d?.topic}".`)
    if (!isStr(d?.title)) push(`${at}: braucht "title".`)
    if (!isStr(d?.question)) push(`${at}: braucht "question" (Aufgabenstellung).`)
    if (!Array.isArray(d?.steps) || d.steps.length === 0 || !d.steps.every(isStr))
      push(`${at}: "steps" muss eine nicht-leere Liste von Lösungsschritten sein.`)
    if (d?.result != null && !isStr(d.result)) push(`${at}: "result" muss Text sein.`)
    if (d?.tips != null && (!Array.isArray(d.tips) || !d.tips.every(isStr)))
      push(`${at}: "tips" muss eine Liste von Texten sein.`)
    if (d?.difficulty != null && ![1, 2, 3].includes(d.difficulty))
      push(`${at}: "difficulty" muss 1, 2 oder 3 sein.`)
  })

  if (opts.requireMinimums) {
    if (flashcards.length < MIN_FLASHCARDS)
      push(`Nur ${flashcards.length} Karteikarten (mindestens ${MIN_FLASHCARDS}).`)
    if (quiz.length < MIN_QUIZ) push(`Nur ${quiz.length} Quiz-Aufgaben (mindestens ${MIN_QUIZ}).`)
    const frac = flashcards.length ? cloze / flashcards.length : 0
    if (frac < MIN_CLOZE_FRACTION)
      push(`Cloze-Anteil ${(frac * 100).toFixed(0)} % (mindestens ${(MIN_CLOZE_FRACTION * 100).toFixed(0)} %).`)
  }

  validatePath(pack.path, topicIds, push)
  return E
}

export function validateBookPack(pack: Json): string[] {
  const E: string[] = []
  const push: Push = (m) => E.push(m)
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    push('Das Buch-Pack ist kein Objekt.')
    return E
  }
  for (const k of ['slug', 'title', 'author', 'accentColor', 'tagline'])
    if (!isStr(pack[k])) push(`Pflichtfeld "${k}" fehlt oder ist leer.`)
  if (isStr(pack.slug) && (!KEY_RE.test(pack.slug) || pack.slug in {}))
    push('"slug" muss klein-mit-bindestrich sein (nur a-z, 0-9, -), z. B. "mein-buch".')
  // pfad-<fach> gehört den Lernpfaden; ihr Lernstand hängt am selben Schlüssel.
  if (isStr(pack.slug) && pack.slug.startsWith('pfad-')) push('"slug" darf nicht mit "pfad-" beginnen.')
  if (!Array.isArray(pack.lessons) || pack.lessons.length === 0) {
    push('"lessons" muss eine nicht-leere Liste sein.')
    return E
  }
  const lessonIds = new Set<string>()
  pack.lessons.forEach((l: Json, li: number) => {
    const lAt = `Lesson #${li + 1}${isStr(l?.title) ? ` ("${l.title}")` : ''}`
    if (!isStr(l?.id)) push(`${lAt}: braucht "id".`)
    else if (lessonIds.has(l.id)) push(`${lAt}: doppelte id "${l.id}".`)
    else lessonIds.add(l.id)
    if (isStr(l?.id) && !isSafeId(l.id)) push(`${lAt}: id ${ID_HINT}`)
    if (!isStr(l?.title)) push(`${lAt}: braucht "title".`)
    if (!Array.isArray(l?.cards) || l.cards.length === 0) {
      push(`${lAt}: braucht eine nicht-leere "cards"-Liste.`)
      return
    }
    l.cards.forEach((c: Json, ci: number) => validateLessonCard(c, push, `${lAt} · Karte #${ci + 1}`, true))
  })
  return E
}

/** Erkennt den Pack-Typ anhand der Felder. */
export function detectPackType(json: Json): 'subject' | 'book' | 'unknown' {
  if (!json || typeof json !== 'object') return 'unknown'
  if (isStr(json.subject) && (json.flashcards || json.quiz || json.path || json.topics || json.drills))
    return 'subject'
  if (isStr(json.slug) && Array.isArray(json.lessons)) return 'book'
  return 'unknown'
}
