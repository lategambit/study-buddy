import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VISUALS, INTERACTIVE_VISUALS } from '../src/content/books/visuals'
import { PATH_MIN_CARDS, PATH_MAX_CARDS } from '../src/lib/validatePack'

/* eslint-disable @typescript-eslint/no-explicit-any */
function loadPack(subject: string): any {
  return JSON.parse(readFileSync(new URL(`../src/content/${subject}.json`, import.meta.url), 'utf8'))
}

const chemie = loadPack('chemie')
const mathe = loadPack('mathe')
const englisch = loadPack('englisch')
const deutsch = loadPack('deutsch')

// Erwartete Struktur der mitgelieferten Lernpfade
const EXPECTED: Record<string, { units: string[]; lessonsPerUnit: number[] }> = {
  chemie: {
    units: ['Elektronen wandern', 'Form und Ladung', 'Kräfte zwischen Teilchen', 'Organische Stoffe'],
    lessonsPerUnit: [2, 2, 2, 2],
  },
  mathe: {
    units: ['Parabeln verstehen', 'Das Beste herausholen', 'Längen und Veränderungen', 'Winkel und Seiten'],
    lessonsPerUnit: [3, 1, 3, 2],
  },
  englisch: {
    units: ['Ifs and Reports', 'Shift the Focus', 'Build Your Text'],
    lessonsPerUnit: [2, 2, 2],
  },
  deutsch: {
    units: ['Argumente prüfen', 'Diskutieren und schreiben'],
    lessonsPerUnit: [2, 3],
  },
}

for (const pack of [chemie, mathe, englisch, deutsch]) {
  const expected = EXPECTED[pack.subject]

  test(`Lernpfad ${pack.subject}: Units und Lesson-Anzahl wie erwartet`, () => {
    assert.ok(pack.path, `${pack.subject} hat keinen Lernpfad`)
    assert.deepEqual(
      pack.path.units.map((u: any) => u.title),
      expected.units,
    )
    assert.deepEqual(
      pack.path.units.map((u: any) => u.lessons.length),
      expected.lessonsPerUnit,
    )
  })

  test(`Lernpfad ${pack.subject}: Karten-Anzahl ${PATH_MIN_CARDS}-${PATH_MAX_CARDS} je Lesson`, () => {
    for (const u of pack.path.units) {
      for (const l of u.lessons) {
        assert.ok(
          l.cards.length >= PATH_MIN_CARDS && l.cards.length <= PATH_MAX_CARDS,
          `${pack.subject}/${l.id}: ${l.cards.length} Karten`,
        )
      }
    }
  })

  test(`Lernpfad ${pack.subject}: Lesson-Topics existieren im Pack`, () => {
    const topics = new Set(pack.topics.map((t: any) => t.id))
    for (const u of pack.path.units) {
      for (const l of u.lessons) {
        assert.ok(topics.has(l.topic), `${l.id}: unbekanntes Topic "${l.topic}"`)
      }
    }
  })

  test(`Lernpfad ${pack.subject}: alle referenzierten Visuals existieren`, () => {
    for (const u of pack.path.units) {
      for (const l of u.lessons) {
        for (const c of l.cards) {
          if (c.visual) {
            assert.ok(
              VISUALS[c.visual] || INTERACTIVE_VISUALS[c.visual],
              `${l.id}: Visual "${c.visual}" fehlt in der Registry`,
            )
          }
        }
      }
    }
  })
}

test('Lernpfade nutzen mindestens 4 SVG-Visuals (u. a. Redox, Parabel-Scheitel, Pythagoras)', () => {
  const used = new Set<string>()
  for (const pack of [chemie, mathe, englisch]) {
    for (const u of pack.path.units) {
      for (const l of u.lessons) {
        for (const c of l.cards) if (c.visual) used.add(c.visual)
      }
    }
  }
  assert.ok(used.size >= 4, `nur ${used.size} verschiedene Visuals genutzt`)
  for (const required of ['redox-transfer', 'parabel-scheitel', 'pythagoras-squares']) {
    assert.ok(used.has(required), `Pflicht-Visual "${required}" wird nicht genutzt`)
  }
})
