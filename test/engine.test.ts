import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  nextState,
  isDue,
  intervalDays,
  MS_DAY,
  type CardState,
} from '../src/lib/leitnerCore'
import { initAdaptive, applyResult, pickQuestion, checkNumber, shuffle } from '../src/lib/quizEngine'
import { applyQuizResult, type ErrorEntry } from '../src/lib/errorDeck'
import type { QuizQuestion } from '../src/content/schema'

const NOW = 1_700_000_000_000

// --- Leitner ----------------------------------------------------------------
test('Leitner: richtig → Box +1 mit korrektem Fälligkeitsintervall', () => {
  const s = nextState(undefined, true, NOW) // new (box 1) → correct → box 2
  assert.equal(s.box, 2)
  assert.equal(s.due, NOW + intervalDays(2) * MS_DAY) // 2 days
})

test('Leitner: Box 3 richtig → Box 4 (8 Tage)', () => {
  const prev: CardState = { box: 3, due: NOW, last: NOW }
  const s = nextState(prev, true, NOW)
  assert.equal(s.box, 4)
  assert.equal(s.due, NOW + 8 * MS_DAY)
})

test('Leitner: falsch → zurück in Box 1 (1 Tag)', () => {
  const prev: CardState = { box: 4, due: NOW, last: NOW }
  const s = nextState(prev, false, NOW)
  assert.equal(s.box, 1)
  assert.equal(s.due, NOW + 1 * MS_DAY)
})

test('Leitner: Box 5 bleibt bei 5 (Maximum)', () => {
  const prev: CardState = { box: 5, due: NOW, last: NOW }
  assert.equal(nextState(prev, true, NOW).box, 5)
})

test('Leitner: Fälligkeit überlebt "Reload" (deterministisch aus dem State)', () => {
  const s = nextState(undefined, true, NOW) // due in 2 days
  // Direkt nach dem Lernen NICHT fällig …
  assert.equal(isDue(s, NOW + 1 * MS_DAY), false)
  // … aber nach Ablauf des Intervalls schon.
  assert.equal(isDue(s, NOW + 2 * MS_DAY), true)
  // Neue Karte (kein State) ist sofort fällig.
  assert.equal(isDue(undefined, NOW), true)
})

// --- Adaptive Quiz ----------------------------------------------------------
test('Quiz: 2 richtig in Folge → schwerer', () => {
  let a = initAdaptive(1)
  a = applyResult(a, true)
  assert.equal(a.difficulty, 1) // erst nach dem 2. richtigen
  a = applyResult(a, true)
  assert.equal(a.difficulty, 2)
})

test('Quiz: 2 falsch in Folge → leichter', () => {
  let a = initAdaptive(3)
  a = applyResult(a, false)
  a = applyResult(a, false)
  assert.equal(a.difficulty, 2)
})

test('Quiz: gemischte Antworten ändern die Schwierigkeit nicht', () => {
  let a = initAdaptive(2)
  a = applyResult(a, true)
  a = applyResult(a, false)
  assert.equal(a.difficulty, 2)
})

test('Quiz: Schwierigkeit bleibt in [1,3]', () => {
  let a = initAdaptive(3)
  a = applyResult(a, true)
  a = applyResult(a, true)
  assert.equal(a.difficulty, 3)
  let b = initAdaptive(1)
  b = applyResult(b, false)
  b = applyResult(b, false)
  assert.equal(b.difficulty, 1)
})

test('Quiz: pickQuestion wählt ungestellte Frage nächster Schwierigkeit', () => {
  const pool: QuizQuestion[] = [
    { id: 'a', topic: 't', type: 'choice', difficulty: 1, question: '', explanation: '' },
    { id: 'b', topic: 't', type: 'choice', difficulty: 3, question: '', explanation: '' },
  ]
  const picked = pickQuestion(pool, 3, new Set(['a']))
  assert.equal(picked?.id, 'b')
  assert.equal(pickQuestion(pool, 1, new Set(['a', 'b'])), null)
})

test('Quiz: Zahleneingabe mit Toleranz', () => {
  assert.equal(checkNumber(5.0, 5, 0), true)
  assert.equal(checkNumber(109.4, 109.5, 0.5), true)
  assert.equal(checkNumber(7, 5, 0.5), false)
})

test('shuffle behält alle Elemente', () => {
  const out = shuffle([1, 2, 3, 4, 5])
  assert.deepEqual([...out].sort(), [1, 2, 3, 4, 5])
})

// --- Fehler-Deck ------------------------------------------------------------
function input(id: string, isCorrect: boolean) {
  return {
    questionId: id,
    subject: 'mathe',
    topic: 't',
    question: 'q',
    given: 'x',
    correct: 'y',
    isCorrect,
  }
}

test('Fehler-Deck: falsche Aufgabe landet drin', () => {
  const deck = applyQuizResult({}, input('q1', false), NOW)
  assert.ok(deck['q1'])
  assert.equal(deck['q1'].streak, 0)
})

test('Fehler-Deck: 2× richtig in Folge → raus', () => {
  let deck: Record<string, ErrorEntry> = {}
  deck = applyQuizResult(deck, input('q1', false), NOW) // rein
  deck = applyQuizResult(deck, input('q1', true), NOW) // streak 1
  assert.ok(deck['q1'])
  assert.equal(deck['q1'].streak, 1)
  deck = applyQuizResult(deck, input('q1', true), NOW) // streak 2 → raus
  assert.equal(deck['q1'], undefined)
})

test('Fehler-Deck: falsch setzt die Serie zurück', () => {
  let deck: Record<string, ErrorEntry> = {}
  deck = applyQuizResult(deck, input('q1', false), NOW)
  deck = applyQuizResult(deck, input('q1', true), NOW) // streak 1
  deck = applyQuizResult(deck, input('q1', false), NOW) // reset → streak 0, bleibt drin
  assert.ok(deck['q1'])
  assert.equal(deck['q1'].streak, 0)
})

test('Fehler-Deck: richtige Antwort auf Nicht-Deck-Frage ändert nichts', () => {
  const deck = applyQuizResult({}, input('q9', true), NOW)
  assert.equal(Object.keys(deck).length, 0)
})
