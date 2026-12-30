import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unlockedTopics, gateByTopic } from '../src/lib/topicGating'

/* eslint-disable @typescript-eslint/no-explicit-any */
const pack: any = {
  path: {
    units: [
      { id: 'u1', title: 'U1', lessons: [{ id: 'l1', topic: 'a' }, { id: 'l2', topic: 'b' }] },
      { id: 'u2', title: 'U2', lessons: [{ id: 'l3', topic: 'c' }] },
    ],
  },
}

test('unlockedTopics: nur Themen abgeschlossener Lektionen', () => {
  const done = new Set(['l1'])
  const set = unlockedTopics(pack, (id) => done.has(id))
  assert.deepEqual([...set!].sort(), ['a'])
})

test('unlockedTopics: kein Pfad → null (keine Sperre)', () => {
  assert.equal(unlockedTopics({ path: undefined } as any, () => false), null)
  assert.equal(unlockedTopics({ path: { units: [] } } as any, () => false), null)
})

test('gateByTopic: filtert, null lässt alles durch', () => {
  const cards = [{ topic: 'a' }, { topic: 'b' }, { topic: 'c' }]
  assert.deepEqual(gateByTopic(cards, new Set(['a', 'c'])), [{ topic: 'a' }, { topic: 'c' }])
  assert.deepEqual(gateByTopic(cards, null), cards)
})

test('unlockedTopics: Themen ohne Lektion öffnen mit der ersten fertigen Lektion', () => {
  const withTopics = { ...pack, topics: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'x', name: 'X' }] }
  assert.deepEqual([...unlockedTopics(withTopics, () => false)!], [])
  assert.deepEqual([...unlockedTopics(withTopics, (id) => id === 'l1')!].sort(), ['a', 'x'])
})

test('Mitgelieferte Packs: nach allen Lektionen ist jede Karte und jede Frage erreichbar', () => {
  for (const name of ['mathe', 'chemie', 'englisch', 'deutsch']) {
    const p = JSON.parse(readFileSync(new URL(`../src/content/${name}.json`, import.meta.url), 'utf8'))
    const unlocked = unlockedTopics(p, () => true)
    assert.equal(gateByTopic(p.flashcards, unlocked).length, p.flashcards.length, name)
    assert.equal(gateByTopic(p.quiz, unlocked).length, p.quiz.length, name)
  }
})
