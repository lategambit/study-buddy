import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weakestTopic } from '../src/lib/masteryCore'

/* eslint-disable @typescript-eslint/no-explicit-any */
const pack: any = {
  subject: 'chemie',
  topics: [{ id: 'redox' }, { id: 'epa' }, { id: 'ww' }],
}

test('weakestTopic: niedrigste Trefferquote gewinnt', () => {
  const stats = {
    'chemie:redox': { correct: 9, total: 10 }, // 90 %
    'chemie:epa': { correct: 3, total: 10 }, // 30 % ← schwächstes
    'chemie:ww': { correct: 7, total: 10 }, // 70 %
  }
  assert.equal(weakestTopic(pack, stats), 'epa')
})

test('weakestTopic: ohne Daten → erstes Thema (nicht zufällig)', () => {
  assert.equal(weakestTopic(pack, {}), 'redox')
})

test('weakestTopic: respektiert freigeschaltete Kandidaten', () => {
  const stats = { 'chemie:epa': { correct: 1, total: 10 } }
  // epa ist nicht freigeschaltet → fällt raus; nur redox/ww erlaubt, keine Daten → redox
  assert.equal(weakestTopic(pack, stats, new Set(['redox', 'ww'])), 'redox')
})
