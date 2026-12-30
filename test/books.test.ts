import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateBookPack, validateSubjectPack } from '../src/lib/validatePack'
import { lernGuide } from '../src/content/books/lernGuide'

const example = (name: string) =>
  JSON.parse(readFileSync(new URL(`../examples/${name}`, import.meta.url), 'utf8'))

test('Lern-Guide ist schema-valide', () => {
  const errs = validateBookPack(lernGuide)
  assert.deepEqual(errs, [], `\n${errs.join('\n')}\n`)
})

test('examples/buch-pack.json lässt sich importieren', () => {
  assert.deepEqual(validateBookPack(example('buch-pack.json')), [])
})

test('examples/fach-pack.json lässt sich importieren', () => {
  assert.deepEqual(validateSubjectPack(example('fach-pack.json'), {}), [])
})
