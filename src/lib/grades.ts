// Reine Notenlogik für die deutsche Skala 1–6. Kein Speicher, voll testbar.
//
// "sa" = große schriftliche Prüfung (Klassenarbeit, je nach Land auch Schulaufgabe oder Schularbeit),
// "klein" = alles andere (Tests, mündlich, Referate).
//
// Schnitt:
//   Fach MIT Klassenarbeiten:  (w · Ø Klassenarbeiten + Ø kleine Leistungen) / (w + 1)
//   Fach OHNE Klassenarbeiten: Ø kleine Leistungen
// Das Gewicht w ist einstellbar (Standard 2).
// Zeugnisnote: gerundet; im Grenzband um x,5 → Ermessensbereich (nicht hart runden).

/** Standard-Gewicht der Klassenarbeiten gegenüber den kleinen Leistungen. */
export const DEFAULT_SA_WEIGHT = 2

export type Category = 'sa' | 'klein'

export interface Grade {
  id: string
  subject: string
  category: Category
  type: string
  value: number // 1..6 (Dezimalstellen erlaubt, z. B. 2.5)
  date: string // ISO yyyy-mm-dd
}

/** Margin below the .5 tipping point that still safely rounds to the target. */
export const SECURE_MARGIN = 0.49

export function clampGrade(n: number): number {
  return Math.min(6, Math.max(1, n))
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function avg(values: number[]): number | null {
  if (values.length === 0) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

/** Gesamtschnitt aus den beiden Kategorie-Mittelwerten. */
export function gesamtschnitt(
  saAvg: number | null,
  kleinAvg: number | null,
  hasSA: boolean,
  saWeight = DEFAULT_SA_WEIGHT,
): number | null {
  if (!hasSA) return kleinAvg
  if (saAvg != null && kleinAvg != null) return (saWeight * saAvg + kleinAvg) / (saWeight + 1)
  if (saAvg != null) return saAvg
  return kleinAvg
}

export interface SubjectAverages {
  saAvg: number | null
  kleinAvg: number | null
  schnitt: number | null
}

export function computeAverages(
  grades: Pick<Grade, 'category' | 'value'>[],
  hasSA: boolean,
  saWeight = DEFAULT_SA_WEIGHT,
): SubjectAverages {
  const saAvg = avg(grades.filter((g) => g.category === 'sa').map((g) => g.value))
  const kleinAvg = avg(grades.filter((g) => g.category === 'klein').map((g) => g.value))
  return { saAvg, kleinAvg, schnitt: gesamtschnitt(saAvg, kleinAvg, hasSA, saWeight) }
}

export interface Zeugnis {
  note: number // best single rounded note
  low: number
  high: number
  ermessensbereich: boolean
}

/** Voraussichtliche Zeugnisnote; im Grenzband (frac 0.45–0.55) Ermessensbereich. */
export function zeugnisnote(schnitt: number): Zeugnis {
  const base = Math.floor(schnitt)
  const frac = schnitt - base
  if (frac >= 0.45 && frac <= 0.55) {
    const low = clampGrade(base)
    const high = clampGrade(base + 1)
    return { note: clampGrade(frac < 0.5 ? base : base + 1), low, high, ermessensbereich: low !== high }
  }
  const note = clampGrade(frac < 0.5 ? base : base + 1)
  return { note, low: note, high: note, ermessensbereich: false }
}

export type Ampel = 'erreicht' | 'knapp' | 'gefaehrdet'

/** Ampel relativ zur Zielnote: am/unter Ziel = grün, bis ½ Note drüber = gelb, sonst rot. */
export function ampel(schnitt: number, target: number): Ampel {
  const diff = schnitt - target
  if (diff <= 0) return 'erreicht'
  if (diff <= 0.5) return 'knapp'
  return 'gefaehrdet'
}

/** Trend vs. vorherigen Stand: -1 besser (kleinere Note), +1 schlechter, 0 gleich. */
export function trend(current: number | null, previous: number | null): -1 | 0 | 1 {
  if (current == null || previous == null) return 0
  if (current < previous - 0.001) return -1
  if (current > previous + 0.001) return 1
  return 0
}

// --- "Was brauche ich?"-Rechner ---------------------------------------------

export interface PlanInput {
  saValues: number[]
  kleinValues: number[]
  hasSA: boolean
  /** Gewicht der Klassenarbeiten (Standard 2) */
  saWeight?: number
  target: number
  remainingSA: number
  remainingKlein: number
}

export type Needed =
  | { kind: 'grade'; avg: number; affordable: number }
  | { kind: 'secure' } // selbst eine 6 reicht
  | { kind: 'impossible' } // auch lauter 1en reichen nicht

export interface PlanResult {
  currentSchnitt: number | null
  neededSA: Needed | null
  neededKlein: Needed | null
  bestCase: number | null
  worstCase: number | null
  guaranteed: boolean
  unreachable: boolean
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0)
}

function projected(
  saSum: number,
  saCount: number,
  klSum: number,
  klCount: number,
  hasSA: boolean,
  saWeight: number,
  add: { saN: number; saVal: number; klN: number; klVal: number },
): number | null {
  const saTotal = saCount + add.saN
  const klTotal = klCount + add.klN
  const saAvg = saTotal > 0 ? (saSum + add.saN * add.saVal) / saTotal : null
  const klAvg = klTotal > 0 ? (klSum + add.klN * add.klVal) / klTotal : null
  return gesamtschnitt(saAvg, klAvg, hasSA, saWeight)
}

/** Needed average on the remaining grades of one category, the other category
 *  assumed to stay at its current average. */
function neededAverage(
  ownSum: number,
  ownCount: number,
  otherAvg: number | null,
  isSA: boolean,
  hasSA: boolean,
  saWeight: number,
  target: number,
  remaining: number,
): Needed | null {
  if (remaining <= 0) return null
  if (isSA && !hasSA) return null
  const T = target + SECURE_MARGIN
  // schnitt(g) must be <= T, schnitt linear & increasing in g.
  const w = saWeight
  let maxOwnAvg: number
  if (hasSA) {
    if (isSA) {
      // (w·ownAvg + otherAvg)/(w+1) <= T  → ownAvg <= ((w+1)T − otherAvg)/w ; otherAvg null → SA only
      maxOwnAvg = otherAvg != null ? ((w + 1) * T - otherAvg) / w : T
    } else {
      // (w·otherAvg + ownAvg)/(w+1) <= T → ownAvg <= (w+1)T − w·otherAvg ; otherAvg null → klein only
      maxOwnAvg = otherAvg != null ? (w + 1) * T - w * otherAvg : T
    }
  } else {
    // ohne SA zählt nur Ø klein
    maxOwnAvg = T
  }
  const needed = (maxOwnAvg * (ownCount + remaining) - ownSum) / remaining
  if (needed >= 6) return { kind: 'secure' }
  if (needed < 1) return { kind: 'impossible' }
  return { kind: 'grade', avg: round2(needed), affordable: clampGrade(Math.floor(needed)) }
}

export function plan(input: PlanInput): PlanResult {
  const { saValues, kleinValues, hasSA, target, remainingSA, remainingKlein } = input
  const w = input.saWeight ?? DEFAULT_SA_WEIGHT
  const saSum = sum(saValues)
  const klSum = sum(kleinValues)
  const saCount = saValues.length
  const klCount = kleinValues.length
  const saAvg = avg(saValues)
  const klAvg = avg(kleinValues)

  const currentSchnitt = gesamtschnitt(saAvg, klAvg, hasSA, w)

  const neededSA = neededAverage(saSum, saCount, klAvg, true, hasSA, w, target, remainingSA)
  const neededKlein = neededAverage(klSum, klCount, saAvg, false, hasSA, w, target, remainingKlein)

  const bestCase = projected(saSum, saCount, klSum, klCount, hasSA, w, {
    saN: remainingSA,
    saVal: 1,
    klN: remainingKlein,
    klVal: 1,
  })
  const worstCase = projected(saSum, saCount, klSum, klCount, hasSA, w, {
    saN: remainingSA,
    saVal: 6,
    klN: remainingKlein,
    klVal: 6,
  })

  const T = target + SECURE_MARGIN
  return {
    currentSchnitt: currentSchnitt != null ? round2(currentSchnitt) : null,
    neededSA,
    neededKlein,
    bestCase: bestCase != null ? round2(bestCase) : null,
    worstCase: worstCase != null ? round2(worstCase) : null,
    guaranteed: worstCase != null && worstCase <= T,
    unreachable: bestCase != null && bestCase > T,
  }
}
