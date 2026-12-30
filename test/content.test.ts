import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateSubjectPack, MIN_FLASHCARDS, MIN_QUIZ } from '../src/lib/validatePack'

const subjects = ['chemie', 'mathe', 'englisch', 'deutsch']
/* eslint-disable @typescript-eslint/no-explicit-any */
const packs: any[] = subjects.map((s) =>
  JSON.parse(readFileSync(new URL(`../src/content/${s}.json`, import.meta.url), 'utf8')),
)

for (const pack of packs) {
  test(`content pack "${pack.subject}" validates against the schema`, () => {
    const errors = validateSubjectPack(pack, { requireMinimums: true })
    assert.deepEqual(errors, [], `\n${errors.join('\n')}\n`)
  })

  test(`content pack "${pack.subject}" meets the minimum counts`, () => {
    assert.ok(pack.flashcards.length >= MIN_FLASHCARDS)
    assert.ok(pack.quiz.length >= MIN_QUIZ)
  })
}

test('quiz ids are globally unique across packs', () => {
  const seen = new Set<string>()
  for (const pack of packs) {
    for (const q of pack.quiz) {
      assert.ok(!seen.has(q.id), `duplicate quiz id "${q.id}"`)
      seen.add(q.id)
    }
  }
})

test('flashcard ids are globally unique across packs', () => {
  const seen = new Set<string>()
  for (const pack of packs) {
    for (const c of pack.flashcards) {
      assert.ok(!seen.has(c.id), `duplicate flashcard id "${c.id}"`)
      seen.add(c.id)
    }
  }
})
