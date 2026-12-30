import type { BookPack } from './types'
import { lernGuide } from './lernGuide'

export type { BookPack, Lesson, BookCard } from './types'

// Bücher-Liste/Lookup kommen aus der Content-Registry (Bundle + Importe + Pfad-Packs).
export { getBook, bookPackList, booksSection } from '../registry'

export const LERN_GUIDE = lernGuide

export function totalCards(pack: BookPack): number {
  return pack.lessons.reduce((n, l) => n + l.cards.length, 0)
}
