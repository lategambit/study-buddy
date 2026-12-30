import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { todayISO } from './planner'
import { haptic } from '@/lib/haptics'
import { useActivity } from './activity'

// Pomodoro 25/5, lange Pause nach 4 Runden. Zeit ist timestamp-basiert, läuft
// also korrekt weiter, auch wenn der Bildschirm gesperrt war.
export const FOCUS_SEC = 25 * 60
export const BREAK_SEC = 5 * 60
export const LONG_BREAK_SEC = 20 * 60
export const ROUNDS_BEFORE_LONG = 4

export type TimerMode = 'idle' | 'focus' | 'break' | 'longbreak'

interface TimerStore {
  mode: TimerMode
  endsAt: number // ms timestamp
  subject: string | null
  round: number // abgeschlossene Fokus-Runden im Zyklus
  /** Lernzeit pro Tag pro Fach in Minuten: studyLog[yyyy-mm-dd][subject] */
  studyLog: Record<string, Record<string, number>>
  startFocus: (subject: string) => void
  stop: () => void
  /** verarbeitet abgelaufene Phasen; gibt zurück, ob ein Fokus gerade endete */
  tick: (now: number) => 'focus-done' | 'break-done' | null
  logMinutes: (subject: string, minutes: number) => void
}

export const useTimer = create<TimerStore>()(
  persist(
    (set, get) => ({
      mode: 'idle',
      endsAt: 0,
      subject: null,
      round: 0,
      studyLog: {},
      logMinutes: (subject, minutes) =>
        set((s) => {
          const day = todayISO()
          const forDay = { ...(s.studyLog[day] ?? {}) }
          forDay[subject] = (forDay[subject] ?? 0) + minutes
          return { studyLog: { ...s.studyLog, [day]: forDay } }
        }),
      startFocus: (subject) =>
        set(() => ({ mode: 'focus', subject, endsAt: Date.now() + FOCUS_SEC * 1000 })),
      stop: () => set({ mode: 'idle', endsAt: 0 }),
      tick: (now) => {
        const s = get()
        if (s.mode === 'idle' || now < s.endsAt) return null
        if (s.mode === 'focus') {
          // Fokus fertig → Lernzeit buchen, Pause starten
          if (s.subject) get().logMinutes(s.subject, FOCUS_SEC / 60)
          const round = s.round + 1
          const long = round % ROUNDS_BEFORE_LONG === 0
          set({
            mode: long ? 'longbreak' : 'break',
            round,
            endsAt: s.endsAt + (long ? LONG_BREAK_SEC : BREAK_SEC) * 1000,
          })
          return 'focus-done'
        }
        // Pause fertig → idle
        set({ mode: 'idle', endsAt: 0 })
        return 'break-done'
      },
    }),
    { name: 'sb:timer' },
  ),
)

function notify(title: string, body: string): void {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/pwa-192x192.png' })
    }
  } catch {
    /* ignore */
  }
}

/** App-weite Timer-Engine: verarbeitet abgelaufene Phasen (auch nach Sperre),
 *  loggt Lernzeit und feuert Notifications. In App.tsx einmal aufrufen. */
export function useTimerEngine(): void {
  const tick = useTimer((s) => s.tick)
  useEffect(() => {
    const run = () => {
      const t = Date.now()
      let ev: 'focus-done' | 'break-done' | null = null
      for (let e = tick(t); e; e = tick(t)) ev = e
      if (ev === 'focus-done') {
        useActivity.getState().mark()
        haptic(20)
        notify('Fokus vorbei! ☕', 'Mach 5 Minuten Pause.')
      } else if (ev === 'break-done') {
        haptic(20)
        notify('Pause vorbei!', 'Bereit für die nächste Runde?')
      }
    }
    run()
    const id = setInterval(run, 1000)
    document.addEventListener('visibilitychange', run)
    window.addEventListener('focus', run)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', run)
      window.removeEventListener('focus', run)
    }
  }, [tick])
}

export function remainingSec(endsAt: number, now: number): number {
  return Math.max(0, Math.round((endsAt - now) / 1000))
}

export function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function todayMinutes(studyLog: Record<string, Record<string, number>>): number {
  const day = todayISO()
  return Object.values(studyLog[day] ?? {}).reduce((a, b) => a + b, 0)
}

export function minutesBySubjectLastDays(
  studyLog: Record<string, Record<string, number>>,
  days: number,
): Record<string, number> {
  const out: Record<string, number> = {}
  const now = new Date()
  for (let i = 0; i < days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    for (const [subj, min] of Object.entries(studyLog[iso] ?? {})) {
      out[subj] = (out[subj] ?? 0) + min
    }
  }
  return out
}
