import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ReaderTheme = 'light' | 'sepia' | 'dark'
export const FONT_STEPS = [16, 17.5, 19, 21, 23] // px, 5 Stufen

interface ReaderStore {
  fontStep: number // 0..4
  theme: ReaderTheme
  serif: boolean
  /** Lesefortschritt je Dokument (0..1) */
  progress: Record<string, number>
  setFontStep: (n: number) => void
  setTheme: (t: ReaderTheme) => void
  setSerif: (v: boolean) => void
  setProgress: (docId: string, p: number) => void
}

export const useReader = create<ReaderStore>()(
  persist(
    (set) => ({
      fontStep: 1,
      theme: 'dark',
      serif: true,
      progress: {},
      setFontStep: (fontStep) => set({ fontStep: Math.min(4, Math.max(0, fontStep)) }),
      setTheme: (theme) => set({ theme }),
      setSerif: (serif) => set({ serif }),
      setProgress: (docId, p) =>
        set((s) => ({ progress: { ...s.progress, [docId]: Math.min(1, Math.max(0, p)) } })),
    }),
    { name: 'sb:reader' },
  ),
)

export function readStatus(progress: number | undefined): 'neu' | 'angefangen' | 'durch' {
  if (progress == null || progress < 0.02) return 'neu'
  if (progress >= 0.92) return 'durch'
  return 'angefangen'
}
