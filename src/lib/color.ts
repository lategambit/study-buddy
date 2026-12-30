import { type CSSProperties } from 'react'

/** "#3b82f6" -> "59 130 246" (the space-separated RGB triplet our CSS vars use). */
export function hexToRgbTriplet(hex: string): string {
  let h = hex.replace('#', '').trim()
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  }
  const int = parseInt(h, 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return `${r} ${g} ${b}`
}

/** Inline style that overrides --accent for a subtree (subject/book accent). */
export function accentStyle(hex: string): CSSProperties {
  return { ['--accent' as string]: hexToRgbTriplet(hex) } as CSSProperties
}
