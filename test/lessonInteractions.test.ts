import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  isSortedSequence,
  seededShuffle,
  gradeClassify,
  hitsTarget,
  formatLive,
} from '../src/lib/lessonInteractions'

test('isSortedSequence: nur die vollständige aufsteigende Folge ist korrekt', () => {
  assert.equal(isSortedSequence([0, 1, 2], 3), true)
  assert.equal(isSortedSequence([0, 2, 1], 3), false)
  assert.equal(isSortedSequence([0, 1], 3), false) // unvollständig
  assert.equal(isSortedSequence([], 0), true)
})

test('seededShuffle: deterministisch + Permutation derselben Elemente', () => {
  const src = ['a', 'b', 'c', 'd', 'e']
  const a = seededShuffle(src, 42)
  const b = seededShuffle(src, 42)
  assert.deepEqual(a, b) // gleicher Seed → gleiches Ergebnis
  assert.deepEqual([...a].sort(), [...src].sort()) // nichts verloren
  assert.equal(src[0], 'a') // Original unverändert
})

test('gradeClassify: zählt korrekt, erkennt fertig + alles-richtig', () => {
  const correct = [0, 1, 0]
  assert.deepEqual(gradeClassify([null, null, null], correct), { correct: 0, total: 3, done: false, allCorrect: false })
  assert.deepEqual(gradeClassify([0, 1, 0], correct), { correct: 3, total: 3, done: true, allCorrect: true })
  assert.deepEqual(gradeClassify([0, 0, 0], correct), { correct: 2, total: 3, done: true, allCorrect: false })
})

test('hitsTarget: inklusive Grenzen', () => {
  assert.equal(hitsTarget(1.0, { min: 0.4, max: 1.8 }), true)
  assert.equal(hitsTarget(0.4, { min: 0.4, max: 1.8 }), true)
  assert.equal(hitsTarget(1.8, { min: 0.4, max: 1.8 }), true)
  assert.equal(hitsTarget(2.0, { min: 0.4, max: 1.8 }), false)
  assert.equal(hitsTarget(0.3, { min: 0.4, max: 1.8 }), false)
})

test('formatLive: {v} ersetzen, Dezimalkomma', () => {
  assert.equal(formatLive('ΔEN = {v}', 1), 'ΔEN = 1')
  assert.equal(formatLive('ΔEN = {v}', 1.4), 'ΔEN = 1,4')
})
