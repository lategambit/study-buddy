import { useSettings } from '@/store/settings'

/** Subtle haptic tick on supported devices, gated by the user's setting. */
export function haptic(ms = 10): void {
  try {
    if (!useSettings.getState().haptics) return
    navigator.vibrate?.(ms)
  } catch {
    /* not supported — ignore */
  }
}
