import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'dark' | 'light'

interface SettingsState {
  theme: Theme
  /** has the user completed the first-run "Deine Fächer" onboarding? */
  onboarded: boolean
  /** allow subtle haptics (navigator.vibrate) on supported devices */
  haptics: boolean
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  setOnboarded: (v: boolean) => void
  setHaptics: (v: boolean) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      onboarded: false,
      haptics: true,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setOnboarded: (onboarded) => set({ onboarded }),
      setHaptics: (haptics) => set({ haptics }),
    }),
    { name: 'sb:settings' },
  ),
)

/** Apply the theme class + status-bar color to <html>. Call on theme change. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  const color = theme === 'dark' ? '#09090b' : '#fafafa'
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute('content', color))
}
