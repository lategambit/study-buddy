import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drillToQuizQuestion, ratingIsCorrect, drillProgress, nextUndoneDrill } from '../src/lib/drills'
import { validateSubjectPack } from '../src/lib/validatePack'
import { prepareSubjectImport } from '../src/lib/packMerge'
import type { DrillTask } from '../src/content/schema'

/* eslint-disable @typescript-eslint/no-explicit-any */

const drill: DrillTask = {
  id: 'ma-d1',
  topic: 'pythagoras',
  title: 'Typ 1: Hypotenuse',
  question: 'Katheten a = 6 cm, b = 8 cm. Berechne die Hypotenuse.',
  steps: ['c² = a² + b² ansetzen', 'c² = 36 + 64 = 100', 'Wurzel ziehen: c = 10 cm'],
  result: 'c = 10 cm',
  difficulty: 1,
}

test('Drill → selfcheck-Quizfrage (für das Fehler-Deck)', () => {
  const q = drillToQuizQuestion(drill)
  assert.equal(q.type, 'selfcheck')
  assert.equal(q.id, 'ma-d1')
  assert.equal(q.answer, 'c = 10 cm')
  assert.ok((q.explanation as string).includes('1. c² = a² + b²'))
})

test('Bewertung: nur "richtig" ist korrekt — Teilweise/Falsch → Fehler-Deck', () => {
  assert.equal(ratingIsCorrect('richtig'), true)
  assert.equal(ratingIsCorrect('teilweise'), false)
  assert.equal(ratingIsCorrect('falsch'), false)
})

test('Fortschritt + nächste ungemachte Aufgabe', () => {
  const drills = [drill, { ...drill, id: 'ma-d2' }, { ...drill, id: 'ma-d3' }]
  const status = { 'ma-d1': { rating: 'richtig', at: 1 } }
  assert.deepEqual(drillProgress(drills, status), { done: 1, total: 3 })
  assert.equal(nextUndoneDrill(drills, status)?.id, 'ma-d2')
})

test('Validator: Drill ohne steps → lesbarer Fehler; valider Drill passt', () => {
  const base = { subject: 'tfach', name: 'T', emoji: '🧪', topics: [{ id: 'pythagoras', name: 'P' }] }
  const bad: any = { ...base, drills: [{ id: 'd1', topic: 'pythagoras', title: 'T', question: 'Q' }] }
  assert.ok(validateSubjectPack(bad, {}).some((m) => /Drill-Aufgabe #1.*steps/.test(m)))
  const good: any = { ...base, drills: [drill] }
  assert.deepEqual(validateSubjectPack(good, {}), [])
})

test('Merge: kollidierende Drill-IDs werden gesuffixt, owned.drillIds gefüllt', () => {
  const existing: any = {
    subject: 'mathe',
    name: 'Mathe',
    emoji: '📐',
    topics: [{ id: 'pythagoras', name: 'P' }],
    flashcards: [],
    quiz: [],
    drills: [drill],
  }
  const imp: any = {
    subject: 'mathe',
    name: 'Mathe',
    emoji: '📐',
    drills: [{ ...drill }, { ...drill, id: 'ma-d9' }],
  }
  const { pack, owned, summary } = prepareSubjectImport(imp, existing, 'TKN')
  assert.equal(pack.drills![0].id, 'ma-d1~impTKN')
  assert.equal(pack.drills![1].id, 'ma-d9')
  assert.deepEqual(owned.drillIds, ['ma-d1~impTKN', 'ma-d9'])
  assert.equal(summary.drills, 2)
})
