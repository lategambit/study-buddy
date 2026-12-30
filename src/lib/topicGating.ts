// Path-Gating: Karten/Quiz eines Fachs nur für Themen, deren Pfad-Lektionen
// schon ABGESCHLOSSEN sind. Rein + Node-testbar (isLessonDone wird injiziert).

import type { ContentPack } from '@/content/schema'

/** Freigeschaltete Themen = Themen mit ≥1 abgeschlossenen Pfad-Lektion.
 *  Themen ohne eigene Lektion kommen dazu, sobald irgendeine Lektion fertig ist.
 *  Kein Pfad vorhanden → null (= keine Sperre, alle Themen verfügbar). */
export function unlockedTopics(
  pack: Pick<ContentPack, 'path'> & Partial<Pick<ContentPack, 'topics'>>,
  isLessonDone: (lessonId: string) => boolean,
): Set<string> | null {
  const units = pack.path?.units
  if (!units || units.length === 0) return null
  const set = new Set<string>()
  for (const u of units) for (const l of u.lessons) if (isLessonDone(l.id)) set.add(l.topic)
  if (set.size > 0) {
    const withLesson = new Set(units.flatMap((u) => u.lessons.map((l) => l.topic)))
    for (const t of pack.topics ?? []) if (!withLesson.has(t.id)) set.add(t.id)
  }
  return set
}

/** Filtert Items (Karten/Quiz) auf freigeschaltete Themen.
 *  unlocked === null → unverändert (kein Pfad → keine Sperre). */
export function gateByTopic<T extends { topic: string }>(items: T[], unlocked: Set<string> | null): T[] {
  if (!unlocked) return items
  return items.filter((it) => unlocked.has(it.topic))
}
