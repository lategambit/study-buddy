// Tiefer Content-Audit über die bestehenden Tests hinaus.
import { readFileSync } from 'node:fs'

const subjects = ['chemie', 'mathe', 'deutsch', 'englisch']
const problems = []
const note = (s, m) => problems.push(`[${s}] ${m}`)

// Visual-IDs aus visuals.tsx ziehen (statische VISUALS + INTERACTIVE_VISUALS).
const visualsSrc = readFileSync(new URL('../src/content/books/visuals.tsx', import.meta.url), 'utf8')
const visualIds = new Set([...visualsSrc.matchAll(/'([a-z0-9-]+)':\s*[A-Z][A-Za-z]+,/g)].map((m) => m[1]))

const clozeOk = (s) => {
  if (!s.includes('{{') || !s.includes('}}')) return false
  let depth = 0
  for (let i = 0; i < s.length - 1; i++) {
    if (s[i] === '{' && s[i + 1] === '{') { depth++; i++ }
    else if (s[i] === '}' && s[i + 1] === '}') { depth--; i++; if (depth < 0) return false }
  }
  return depth === 0
}

for (const subj of subjects) {
  let pack
  try {
    pack = JSON.parse(readFileSync(new URL(`../src/content/${subj}.json`, import.meta.url), 'utf8'))
  } catch (e) {
    note(subj, `JSON PARSE FEHLER: ${e.message}`)
    continue
  }

  const topicIds = new Set((pack.topics ?? []).map((t) => t.id))

  // (A) globale Eindeutigkeit quiz + drills (gemeinsamer Namensraum via allQuizById)
  const qd = new Map()
  for (const q of pack.quiz ?? []) {
    if (qd.has(q.id)) note(subj, `quiz/drill-ID doppelt: ${q.id}`)
    qd.set(q.id, 'quiz')
  }
  for (const d of pack.drills ?? []) {
    if (qd.has(d.id)) note(subj, `quiz/drill-ID-KOLLISION (errorDeck/replay bricht): ${d.id} (auch ${qd.get(d.id)})`)
    qd.set(d.id, 'drill')
  }

  // flashcards-IDs eindeutig (Leitner-Key)
  const fc = new Set()
  for (const c of pack.flashcards ?? []) {
    if (fc.has(c.id)) note(subj, `flashcard-ID doppelt: ${c.id}`)
    fc.add(c.id)
    if (c.type === 'cloze') {
      if (!c.cloze || !clozeOk(c.cloze)) note(subj, `cloze ${c.id}: fehlendes/unbalanciertes {{...}}`)
    }
  }

  // Pack-Quiz prüfen
  for (const q of pack.quiz ?? []) {
    if (!topicIds.has(q.topic)) note(subj, `quiz ${q.id}: topic "${q.topic}" unbekannt`)
    if (q.type === 'choice') {
      if (!Array.isArray(q.options) || q.options.length < 2) note(subj, `quiz ${q.id}: choice braucht >=2 options`)
      else if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) note(subj, `quiz ${q.id}: answer-Index ungültig`)
    } else if (q.type === 'number') {
      if (typeof q.answer !== 'number') note(subj, `quiz ${q.id}: number braucht numerische answer`)
    } else if (q.type === 'selfcheck') {
      if (typeof q.answer !== 'string' || !q.answer) note(subj, `quiz ${q.id}: selfcheck braucht string-answer`)
    } else {
      note(subj, `quiz ${q.id}: unbekannter type "${q.type}"`)
    }
  }

  // Drills
  for (const d of pack.drills ?? []) {
    if (!topicIds.has(d.topic)) note(subj, `drill ${d.id}: topic "${d.topic}" unbekannt`)
    if (!Array.isArray(d.steps) || d.steps.length === 0) note(subj, `drill ${d.id}: steps leer`)
  }

  // Lesson-Karten (path)
  for (const u of pack.path?.units ?? []) {
    for (const l of u.lessons ?? []) {
      let infoRun = 0
      for (const [idx, c] of (l.cards ?? []).entries()) {
        const where = `${l.id}#${idx}(${c.type})`
        if (c.visual && !visualIds.has(c.visual)) note(subj, `${where}: visual "${c.visual}" fehlt in VISUALS`)
        if (['idea', 'example', 'recap'].includes(c.type)) infoRun++
        else infoRun = 0
        if (infoRun > 3) note(subj, `${where}: >3 Info-Karten in Folge`)
        if (c.type === 'fillgap') {
          if (!c.text || !c.text.includes('___')) note(subj, `${where}: fillgap ohne ___`)
          if (!Array.isArray(c.chips) || c.chips.length < 2) note(subj, `${where}: fillgap chips<2`)
          else if (typeof c.answer !== 'number' || c.answer < 0 || c.answer >= c.chips.length) note(subj, `${where}: fillgap answer-Index ungültig`)
        } else if (c.type === 'quiz') {
          if (!Array.isArray(c.options) || c.options.length < 2) note(subj, `${where}: quiz-Karte options<2`)
          else if (typeof c.answer !== 'number' || c.answer < 0 || c.answer >= c.options.length) note(subj, `${where}: quiz-Karte answer-Index ungültig`)
        } else if (c.type === 'binary') {
          if (!Array.isArray(c.options) || c.options.length !== 2) note(subj, `${where}: binary braucht genau 2 options`)
          else if (c.answer !== 0 && c.answer !== 1) note(subj, `${where}: binary answer muss 0/1 sein`)
        }
      }
    }
  }
}

if (problems.length === 0) {
  console.log('OK — keine Content-Probleme gefunden.')
} else {
  console.log(`${problems.length} Probleme:`)
  for (const p of problems) console.log(' - ' + p)
  process.exitCode = 1
}
