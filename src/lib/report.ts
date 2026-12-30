import { useLeitner, boxDistribution } from '@/store/leitner'
import { useQuiz, topicStats, errorEntries } from '@/store/quiz'
import { useGrades, gradesForSubject, enabledSubjects } from '@/store/grades'
import { useTimer, minutesBySubjectLastDays } from '@/store/timer'
import { useActivity, computeStreak } from '@/store/activity'
import { usePlanner, upcomingTermine, daysUntil, TERMIN_LABEL } from '@/store/planner'
import { useBooks, recentSaved } from '@/store/books'
import { getPack, topicName, activeSubjects } from '@/content/packs'
import { subjectName } from '@/content/subjects'
import { computeAverages, zeugnisnote, ampel } from '@/lib/grades'
import { allHighlights } from '@/lib/db'
import { getBook } from '@/content/books'
import type { BookCard } from '@/content/books/types'

const AMPEL_TXT: Record<string, string> = {
  erreicht: '🟢 erreicht',
  knapp: '🟡 knapp',
  gefaehrdet: '🔴 gefährdet',
}

function cardSummary(card: BookCard): string {
  switch (card.type) {
    case 'idea':
    case 'example':
    case 'cta':
      return card.text
    case 'binary':
    case 'quiz':
      return card.question
    case 'fillgap':
      return card.text.replace('___', '___')
    case 'recap':
      return card.points.join(' · ')
    case 'sort':
    case 'classify':
    case 'manipulate':
      return card.prompt
    case 'steps':
      return card.intro
    case 'predict':
      return card.question
  }
}

export async function generateReport(): Promise<string> {
  const now = Date.now()
  const out: string[] = []
  const L = (s = '') => out.push(s)

  const leitner = useLeitner.getState().cards
  const quiz = useQuiz.getState()
  const grades = useGrades.getState()
  const timer = useTimer.getState()
  const planner = usePlanner.getState()
  const books = useBooks.getState()
  const streak = computeStreak(useActivity.getState().days)

  L('# Lern-Report Study Buddy')
  L('')
  L('> Bitte analysieren und gezielt Übungsaufgaben zu den schwächsten Themen stellen. Berücksichtige die Notenlage bei der Priorisierung.')
  L('')
  L(`**Datum:** ${new Date().toLocaleDateString('de-DE')}  ·  **Streak:** ${streak} Tag(e)`)
  L('')

  // --- Lernzeit (14 Tage) ---
  const mins = minutesBySubjectLastDays(timer.studyLog, 14)
  const minsEntries = Object.entries(mins).sort((a, b) => b[1] - a[1])
  L('## Lernzeit (letzte 14 Tage)')
  if (minsEntries.length === 0) L('_Noch keine Lernzeit erfasst._')
  else {
    let total = 0
    for (const [subj, m] of minsEntries) {
      total += m
      L(`- ${subjectName(subj)}: ${m} Min`)
    }
    L(`- **Gesamt: ${total} Min**`)
  }
  L('')

  // --- Karteikarten Box-Verteilung pro Topic ---
  L('## Karteikarten — Box-Verteilung pro Thema')
  let anyCards = false
  for (const s of activeSubjects()) {
    const pack = getPack(s.key)
    if (!pack) continue
    const byTopic = new Map<string, typeof pack.flashcards>()
    for (const c of pack.flashcards) {
      if (!byTopic.has(c.topic)) byTopic.set(c.topic, [])
      byTopic.get(c.topic)!.push(c)
    }
    const topicLines: string[] = []
    for (const [topic, cards] of byTopic) {
      const dist = boxDistribution(cards, leitner)
      if (dist.some((n) => n > 0)) {
        topicLines.push(`  - ${topicName(pack, topic)}: Box ${dist.join('/')}`)
      }
    }
    if (topicLines.length) {
      anyCards = true
      L(`- **${s.name}**`)
      topicLines.forEach((l) => L(l))
    }
  }
  if (!anyCards) L('_Box 1/2/3/4/5 — noch keine Karten gelernt._')
  L('')

  // --- Quiz-Quote pro Topic + Schwächen ---
  L('## Quiz — Trefferquote pro Thema (14 Tage)')
  const stats = topicStats(quiz.history, now)
  const statEntries = Object.entries(stats)
  if (statEntries.length === 0) L('_Noch keine Quiz-Antworten._')
  else {
    const ranked = statEntries
      .map(([key, v]) => ({ key, ...v, acc: v.total ? v.correct / v.total : 0 }))
      .sort((a, b) => a.acc - b.acc)
    for (const r of ranked) {
      const [subj, topic] = r.key.split(':')
      const pack = getPack(subj)
      const tn = pack ? topicName(pack, topic) : topic
      L(`- ${subjectName(subj)} / ${tn}: ${r.correct}/${r.total} richtig (${Math.round(r.acc * 100)} %)`)
    }
    L('')
    L(`**Schwächste Themen:** ${ranked.slice(0, 3).map((r) => {
      const [subj, topic] = r.key.split(':')
      const pack = getPack(subj)
      return pack ? topicName(pack, topic) : topic
    }).join(', ')}`)
  }
  L('')

  // --- Fehler-Deck ---
  const errors = errorEntries(quiz.errorDeck).slice(0, 15)
  L('## Fehler-Deck (aktuell, max. 15)')
  if (errors.length === 0) L('_Leer — alles wiederholt._')
  else {
    for (const e of errors) {
      L(`- **${e.question}**`)
      L(`  - gegeben: ${e.given} · richtig: ${e.correct}`)
    }
  }
  L('')

  // --- Noten ---
  L('## Noten')
  const subjects = enabledSubjects(grades.subjects)
  let anyGrade = false
  for (const sc of subjects) {
    const sg = gradesForSubject(grades.grades, sc.key)
    if (sg.length === 0) continue
    anyGrade = true
    const { schnitt } = computeAverages(sg, sc.hasSA, grades.saWeight)
    if (schnitt == null) continue
    const z = zeugnisnote(schnitt)
    const zlabel = z.ermessensbereich ? `${z.low}–${z.high} (Ermessensbereich)` : `${z.note}`
    const parts = [`Schnitt ${schnitt.toFixed(2)}`, `Zeugnis ${zlabel}`]
    if (sc.target != null) parts.push(`Ziel ${sc.target} ${AMPEL_TXT[ampel(schnitt, sc.target)]}`)
    L(`- **${subjectName(sc.key)}**: ${parts.join(' · ')}`)
  }
  if (!anyGrade) L('_Noch keine Noten eingetragen._')
  // anstehende Termine
  const term = upcomingTermine(planner.termine).slice(0, 6)
  if (term.length) {
    L('')
    L('**Anstehende Termine:**')
    for (const t of term) {
      L(`- ${subjectName(t.subject)} · ${TERMIN_LABEL[t.type]} · in ${daysUntil(t.date)} Tagen (${t.date})`)
    }
  }
  L('')

  // --- Highlights / Notizen ---
  const hls = (await allHighlights()).sort((a, b) => b.createdAt - a.createdAt).slice(0, 10)
  L('## Neueste Markierungen & Notizen (max. 10)')
  if (hls.length === 0) L('_Keine Markierungen._')
  else {
    for (const h of hls) {
      L(`- „${h.text}“${h.note ? ` — _${h.note}_` : ''}`)
    }
  }
  L('')

  // --- Buch-Takeaways ---
  const saved = recentSaved(books.saved, 5)
  L('## Neueste Buch-Takeaways (max. 5)')
  if (saved.length === 0) L('_Keine gespeicherten Karten._')
  else {
    for (const sc of saved) {
      const book = getBook(sc.slug)
      const card = book?.lessons.find((l) => l.id === sc.lessonId)?.cards[sc.index]
      if (card) L(`- ${cardSummary(card)} _(${book?.title})_`)
    }
  }
  L('')
  L('---')
  L('_Erstellt mit Study Buddy._')

  return out.join('\n')
}
