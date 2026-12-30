import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareSubjectImport, prepareBookImport, exclusiveIds } from '../src/lib/packMerge'
import { validateSubjectPack, validateBookPack, detectPackType } from '../src/lib/validatePack'
import { getPack, setImportRecords, subjectPackList } from '../src/content/registry'

/* eslint-disable @typescript-eslint/no-explicit-any */

test('Merge in bestehendes Fach: kollidierende IDs werden gesuffixt, Topic-Refs mitgezogen', () => {
  const existing = getPack('chemie')! // gebündeltes Pack (hat redox, ch-c1)
  const imp: any = {
    subject: 'chemie',
    name: 'Chemie',
    emoji: '🧪',
    hasSchulaufgaben: false,
    topics: [
      { id: 'redox', name: 'Redox (Import)' }, // kollidiert
      { id: 'saeure', name: 'Säure-Base' }, // neu
    ],
    flashcards: [
      { id: 'ch-c1', topic: 'redox', type: 'classic', front: 'A', back: 'B' }, // kollidiert
      { id: 'imp-neu', topic: 'saeure', type: 'classic', front: 'C', back: 'D' }, // neu
    ],
    quiz: [],
  }
  const { pack, owned } = prepareSubjectImport(imp, existing, 'TKN')

  assert.equal(pack.topics[0].id, 'redox~impTKN')
  assert.equal(pack.topics[1].id, 'saeure')
  assert.equal(pack.flashcards[0].id, 'ch-c1~impTKN')
  assert.equal(pack.flashcards[0].topic, 'redox~impTKN') // Referenz mitgezogen
  assert.equal(pack.flashcards[1].id, 'imp-neu')
  assert.equal(pack.flashcards[1].topic, 'saeure')
  assert.deepEqual(owned.cardIds, ['ch-c1~impTKN', 'imp-neu'])
  assert.equal(owned.subject, 'chemie')
})

test('Merge in NEUES Fach: keine Kollision, IDs bleiben, Summary stimmt', () => {
  const imp: any = {
    subject: 'astronomie',
    name: 'Astronomie',
    emoji: '🔭',
    topics: [{ id: 'sterne', name: 'Sterne' }],
    flashcards: [{ id: 'a1', topic: 'sterne', type: 'cloze', cloze: 'Die Sonne ist ein {{Stern}}.' }],
    quiz: [],
    path: {
      units: [
        {
          id: 'u1',
          title: 'Sterne',
          lessons: [
            {
              id: 'u1l1',
              title: 'Was ist ein Stern?',
              topic: 'sterne',
              cards: Array.from({ length: 15 }, () => ({ type: 'idea', text: 'x' })),
            },
          ],
        },
      ],
    },
  }
  const { pack, owned, summary } = prepareSubjectImport(imp, undefined, 'X')
  assert.equal(pack.flashcards[0].id, 'a1')
  assert.equal(pack.path!.units[0].lessons[0].id, 'u1l1')
  assert.deepEqual(owned.lessonIds, ['u1l1'])
  assert.equal(summary.flashcards, 1)
  assert.equal(summary.lessons, 1)
})

test('Import-Validierung erlaubt Teil-Packs + nutzt bekannte Topics', () => {
  const partial: any = {
    subject: 'chemie',
    name: 'Chemie',
    emoji: '🧪',
    flashcards: [{ id: 'x1', topic: 'redox', type: 'classic', front: 'a', back: 'b' }],
  }
  // ohne bekannte Topics: redox unbekannt
  const e1 = validateSubjectPack(partial, {})
  assert.ok(e1.some((m) => m.includes('unbekanntes Thema')))
  // mit bekanntem Topic redox: ok
  const e2 = validateSubjectPack(partial, { knownTopics: new Set(['redox']) })
  assert.deepEqual(e2, [])
})

test('Validierung: menschenlesbarer Fehler bei fehlendem Feld', () => {
  const bad: any = {
    subject: 'chemie',
    name: 'Chemie',
    emoji: '🧪',
    topics: [{ id: 't', name: 'T' }],
    flashcards: [{ id: 'c1', topic: 't', type: 'classic', front: 'nur vorne' }], // back fehlt
  }
  const e = validateSubjectPack(bad, {})
  assert.ok(e.some((m) => /Karteikarte #1.*back/.test(m)), e.join(' | '))
})

test('Validierung: URL-unsichere subject-Keys und IDs werden abgelehnt', () => {
  const badSubject: any = {
    subject: 'mein fach',
    name: 'X',
    emoji: '❓',
    topics: [{ id: 't', name: 'T' }],
  }
  assert.ok(validateSubjectPack(badSubject, {}).some((m) => m.includes('"subject"')))

  const badId: any = {
    subject: 'okfach',
    name: 'X',
    emoji: '❓',
    topics: [{ id: 't', name: 'T' }],
    flashcards: [{ id: 'karte#1', topic: 't', type: 'classic', front: 'a', back: 'b' }],
  }
  assert.ok(
    validateSubjectPack(badId, {}).some((m) => /Karteikarte #1.*id /.test(m)),
    'ID mit # muss abgelehnt werden',
  )
})

test('detectPackType erkennt Fach- und Buch-Packs', () => {
  assert.equal(detectPackType({ subject: 'x', flashcards: [] }), 'subject')
  assert.equal(detectPackType({ slug: 'b', lessons: [] }), 'book')
  assert.equal(detectPackType({ foo: 1 }), 'unknown')
  assert.equal(detectPackType('nope' as any), 'unknown')
})

test('Buch-Import: keepSlug=false suffixt den Slug, kind=book', () => {
  const book: any = {
    slug: 'mein-buch',
    title: 'Mein Buch',
    author: 'X',
    accentColor: '#abc',
    tagline: 't',
    lessons: [{ id: 'l1', title: 'L', cards: [{ type: 'idea', text: 'hi' }] }],
  }
  assert.deepEqual(validateBookPack(book), [])
  const { pack, owned } = prepareBookImport(book, 'TKN', false)
  assert.equal(pack.slug, 'mein-buch~impTKN')
  assert.equal(pack.kind, 'book')
  assert.equal(owned.bookSlug, 'mein-buch~impTKN')
})

const mini = (subject: string, id: string): any => ({
  subject,
  name: 'Test',
  emoji: '🧪',
  topics: [{ id: 't', name: 'T' }],
  flashcards: [{ id, topic: 't', type: 'classic', front: 'A', back: 'B' }],
  quiz: [{ id, topic: 't', type: 'choice', difficulty: 1, question: 'Q', options: ['a', 'b'], answer: 0, explanation: 'E' }],
  drills: [{ id: `${id}-d`, topic: 't', title: 'D', question: 'Q', steps: ['S'] }],
})

test('Neues Fach mit IDs eines anderen Fachs: Karten, Quiz und Aufgaben werden gesuffixt', () => {
  const chemie = getPack('chemie')!
  const imp = mini('astronomie', chemie.flashcards[0].id)
  imp.quiz[0].id = chemie.drills![0].id // Quiz und Aufgaben teilen sich das Fehler-Deck
  imp.drills[0].id = chemie.quiz[0].id
  const { owned } = prepareSubjectImport(imp, undefined, 'TKN', subjectPackList())
  for (const id of [...owned.cardIds, ...owned.quizIds, ...owned.drillIds!]) assert.match(id, /~impTKN$/)
})

test('Löschen: Lernstand bleibt für IDs, die ein anderes Pack auch benutzt', () => {
  assert.deepEqual([...exclusiveIds(['a', 'b'], ['a', 'a', 'b'])], ['b'])
})

test('Reservierte Namen wie "constructor" werden abgelehnt', () => {
  assert.equal(validateSubjectPack(mini('astronomie', 'x1')).length, 0)
  assert.ok(validateSubjectPack(mini('constructor', 'x1')).length > 0)
  assert.ok(validateSubjectPack(mini('astronomie', 'toString')).length > 0)
})

test('Registry: reservierter Name oder kaputter Import blockiert die anderen Packs nicht', (t) => {
  t.mock.method(console, 'error', () => {})
  const rec = (id: string, pack: any): any => ({ id, type: 'subject', name: id, importedAt: 1, pack, owned: {}, summary: {} })
  try {
    assert.equal(getPack('constructor'), undefined)
    setImportRecords([rec('1', mini('constructor', 'x1')), rec('2', { subject: 'chemie', topics: 5 }), rec('3', mini('astronomie', 'x2'))])
    assert.equal(getPack('constructor')?.flashcards.length, 1)
    assert.equal(getPack('astronomie')?.flashcards.length, 1)
    assert.ok(getPack('chemie')!.flashcards.length > 0)
  } finally {
    setImportRecords([])
  }
})

test('Buch mit reserviertem Slug "pfad-…" wird abgelehnt', () => {
  const book = JSON.parse(readFileSync(new URL('../examples/buch-pack.json', import.meta.url), 'utf8'))
  assert.deepEqual(validateBookPack(book), [])
  assert.equal(validateBookPack({ ...book, slug: 'pfad-astro' }).length, 1)
})
