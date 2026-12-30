import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeAverages,
  gesamtschnitt,
  zeugnisnote,
  ampel,
  trend,
  plan,
  round2,
} from '../src/lib/grades'

const approx = (a: number | null, b: number, eps = 0.01) =>
  a != null && Math.abs(a - b) <= eps

// --- Gesamtschnitt ---------------------------------------------------------
test('Fach MIT SA: 2:1-Gewichtung', () => {
  // SA Ø = 2.5, kleine Ø = 5/3 ≈ 1.667 → (2·2.5 + 1.667)/3 ≈ 2.222
  const r = computeAverages(
    [
      { category: 'sa', value: 2 },
      { category: 'sa', value: 3 },
      { category: 'klein', value: 2 },
      { category: 'klein', value: 2 },
      { category: 'klein', value: 1 },
    ],
    true,
  )
  assert.ok(approx(r.saAvg, 2.5))
  assert.ok(approx(r.kleinAvg, 1.667))
  assert.ok(approx(r.schnitt, 2.222), `schnitt=${r.schnitt}`)
})

test('Fach OHNE SA: nur Ø kleine LN', () => {
  const r = computeAverages(
    [
      { category: 'klein', value: 2 },
      { category: 'klein', value: 3 },
      { category: 'klein', value: 4 },
      { category: 'sa', value: 1 }, // wird ignoriert, da ohne SA
    ],
    false,
  )
  assert.ok(approx(r.schnitt, 3.0))
})

test('Gesamtschnitt: Fallbacks bei fehlenden Kategorien', () => {
  assert.ok(approx(gesamtschnitt(2.0, null, true), 2.0)) // nur SA
  assert.ok(approx(gesamtschnitt(null, 3.0, true), 3.0)) // nur kleine
  assert.equal(gesamtschnitt(null, null, true), null)
})

// --- Zeugnisnote ------------------------------------------------------------
test('Zeugnisnote: normales Runden', () => {
  assert.equal(zeugnisnote(2.22).note, 2)
  assert.equal(zeugnisnote(2.22).ermessensbereich, false)
  assert.equal(zeugnisnote(2.7).note, 3)
  assert.equal(zeugnisnote(1.4).note, 1)
})

test('Zeugnisnote: Grenzfall x,5 → Ermessensbereich (nicht hart runden)', () => {
  const z = zeugnisnote(2.5)
  assert.equal(z.ermessensbereich, true)
  assert.equal(z.low, 2)
  assert.equal(z.high, 3)
  // Band um .5
  assert.equal(zeugnisnote(3.48).ermessensbereich, true)
  assert.equal(zeugnisnote(3.6).ermessensbereich, false)
  assert.equal(zeugnisnote(3.6).note, 4)
})

// --- Ampel + Trend ----------------------------------------------------------
test('Ampel relativ zur Zielnote', () => {
  assert.equal(ampel(1.8, 2), 'erreicht')
  assert.equal(ampel(2.0, 2), 'erreicht')
  assert.equal(ampel(2.3, 2), 'knapp')
  assert.equal(ampel(2.6, 2), 'gefaehrdet')
})

test('Trend: besser/gleich/schlechter', () => {
  assert.equal(trend(2.0, 2.4), -1) // bessere (kleinere) Note
  assert.equal(trend(2.4, 2.0), 1)
  assert.equal(trend(2.0, 2.0), 0)
})

// --- "Was brauche ich?"-Rechner --------------------------------------------
test('Plan: nötige SA-Note für die 2 (kleine bleiben) → mindestens eine 3', () => {
  // SA bisher Ø2, kleine Ø2, Ziel 2, noch 1 SA offen.
  const r = plan({
    saValues: [2],
    kleinValues: [2],
    hasSA: true,
    target: 2,
    remainingSA: 1,
    remainingKlein: 0,
  })
  assert.equal(r.neededSA?.kind, 'grade')
  if (r.neededSA?.kind === 'grade') {
    assert.ok(approx(r.neededSA.avg, 3.47, 0.02), `avg=${r.neededSA.avg}`)
    assert.equal(r.neededSA.affordable, 3) // "mindestens eine 3"
  }
})

test('Plan: Entlastung — selbst eine 6 im nächsten Test hält die 2', () => {
  // Sehr gute Lage: SA Ø1, kleine Ø1, Ziel 2, noch 1 Test offen.
  const r = plan({
    saValues: [1, 1],
    kleinValues: [1, 1],
    hasSA: true,
    target: 2,
    remainingSA: 0,
    remainingKlein: 1,
  })
  assert.equal(r.guaranteed, true)
  assert.equal(r.neededKlein?.kind, 'secure')
  // worst case (Test = 6): (2·1 + (1+1+6)/3)/3 = (2 + 2.667)/3 ≈ 1.56
  assert.ok(approx(r.worstCase, 1.56, 0.02), `worst=${r.worstCase}`)
})

test('Plan: Ziel rechnerisch nicht mehr erreichbar', () => {
  const r = plan({
    saValues: [4],
    kleinValues: [4],
    hasSA: true,
    target: 1,
    remainingSA: 1,
    remainingKlein: 0,
  })
  assert.equal(r.unreachable, true)
  assert.equal(r.neededSA?.kind, 'impossible')
})

test('round2 rundet auf zwei Stellen', () => {
  assert.equal(round2(2.2222), 2.22)
  assert.equal(round2(1.555), 1.56)
})

test('Gewicht der Klassenarbeiten ist einstellbar (1:1 und 3:1)', () => {
  assert.equal(gesamtschnitt(2, 4, true, 1), 3)
  assert.equal(gesamtschnitt(2, 4, true, 3), 2.5)
  assert.ok(approx(gesamtschnitt(2, 4, true), 8 / 3)) // Standard 2:1
})

test('Plan rechnet mit dem eingestellten Gewicht', () => {
  const input = { saValues: [3], kleinValues: [3], hasSA: true, target: 2, remainingSA: 1, remainingKlein: 0 }
  // 1:1 → (Ø SA + 3)/2 ≤ 2,49 → Ø SA ≤ 1,98 → nächste Arbeit ≤ 0,96 → unmöglich
  assert.equal(plan({ ...input, saWeight: 1 }).neededSA?.kind, 'impossible')
  // 3:1 → (3 · Ø SA + 3)/4 ≤ 2,49 → Ø SA ≤ 2,32 → nächste Arbeit ≤ 1,64
  const needed = plan({ ...input, saWeight: 3 }).neededSA
  assert.equal(needed?.kind, 'grade')
  assert.ok(needed?.kind === 'grade' && approx(needed.avg, 1.64))
})
