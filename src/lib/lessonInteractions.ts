// Reine, framework-freie Prüf-/Hilfslogik für die interaktiven Lesson-Karten
// (sort, classify, steps, manipulate). In Node testbar — keine React/DOM-Importe.

/** Tap-to-order: Der Nutzer tippt Anzeige-Items; jedes trägt seine korrekte
 *  Zielposition. Richtig, wenn die getippte Folge 0,1,2,…,n−1 ergibt. */
export function isSortedSequence(pickedCorrectPositions: number[], total: number): boolean {
  if (pickedCorrectPositions.length !== total) return false
  return pickedCorrectPositions.every((pos, i) => pos === i)
}

/** Deterministisches Mischen (Fisher–Yates mit Seed) — für stabile Anzeige
 *  ohne Date.now()/Math.random im Render. */
export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = arr.slice()
  let s = (seed % 2147483647) + 1
  const rand = () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** classify: Bewertung der Zuordnungen (null = noch nicht zugewiesen). */
export function gradeClassify(
  assignments: (number | null)[],
  correctBuckets: number[],
): { correct: number; total: number; done: boolean; allCorrect: boolean } {
  const total = correctBuckets.length
  let correct = 0
  let assigned = 0
  for (let i = 0; i < total; i++) {
    if (assignments[i] != null) {
      assigned++
      if (assignments[i] === correctBuckets[i]) correct++
    }
  }
  return { correct, total, done: assigned === total, allCorrect: correct === total }
}

/** manipulate: Wert im Zielbereich? (inklusive Grenzen) */
export function hitsTarget(value: number, target: { min: number; max: number }): boolean {
  return value >= target.min && value <= target.max
}

/** liveLabel-Vorlage: "{v}" durch den (gerundeten) Wert ersetzen. */
export function formatLive(label: string, value: number): string {
  const v = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')
  return label.replace('{v}', v)
}
