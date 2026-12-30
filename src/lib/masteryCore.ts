// Schlanke Lernstand-Heuristik (rein, Node-testbar). Nutzt die vorhandene
// Quiz-Trefferquote pro Thema (topicStats), um den schwächsten Fokus zu wählen
// — ersetzt die blinde Round-Robin-Auswahl im Heute-Tab.

import type { ContentPack } from '@/content/schema'

export interface TopicStat {
  correct: number
  total: number
}

/**
 * Schwächstes Thema = niedrigste Quiz-Trefferquote (min. 1 Versuch). Optional
 * auf `candidates` beschränkt (z. B. freigeschaltete Themen). Ohne jegliche
 * Daten: erstes (Kandidaten-)Thema — NIE zufällig.
 */
export function weakestTopic(
  pack: Pick<ContentPack, 'topics' | 'subject'>,
  stats: Record<string, TopicStat>,
  candidates?: Set<string> | null,
): string | null {
  const topics = pack.topics.filter((t) => !candidates || candidates.has(t.id))
  if (topics.length === 0) return null
  let worst: { id: string; rate: number } | null = null
  for (const t of topics) {
    const s = stats[`${pack.subject}:${t.id}`]
    if (!s || s.total === 0) continue
    const rate = s.correct / s.total
    if (!worst || rate < worst.rate) worst = { id: t.id, rate }
  }
  return worst?.id ?? topics[0].id
}
