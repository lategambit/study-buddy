import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Square, Coffee } from 'lucide-react'
import { Screen, AppBar, Pressable } from '@/components/ui'
import { getSubject } from '@/content/subjects'
import { activeSubjects } from '@/content/packs'
import {
  useTimer,
  remainingSec,
  fmtClock,
  todayMinutes,
  FOCUS_SEC,
  BREAK_SEC,
  LONG_BREAK_SEC,
  ROUNDS_BEFORE_LONG,
  type TimerMode,
} from '@/store/timer'
import { accentStyle } from '@/lib/color'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

const MODE_TOTAL: Record<TimerMode, number> = {
  idle: FOCUS_SEC,
  focus: FOCUS_SEC,
  break: BREAK_SEC,
  longbreak: LONG_BREAK_SEC,
}

const MODE_LABEL: Record<TimerMode, string> = {
  idle: 'Bereit',
  focus: 'Fokus',
  break: 'Pause',
  longbreak: 'Lange Pause',
}

export function TimerScreen() {
  const navigate = useNavigate()
  const { mode, endsAt, subject, round, studyLog, startFocus, stop } = useTimer()
  const [now, setNow] = useState(() => Date.now())
  const subjectOptions = activeSubjects()
  const [pick, setPick] = useState(subjectOptions[0]?.key ?? 'chemie')

  // Anzeige-Tick (die Engine in App.tsx verarbeitet die Phasen-Übergänge).
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const running = mode !== 'idle'
  const activeSubject = running ? subject : pick
  const meta = getSubject(activeSubject ?? '')
  const remain = running ? remainingSec(endsAt, now) : FOCUS_SEC
  const total = MODE_TOTAL[mode]
  const frac = total > 0 ? 1 - remain / total : 0

  function start() {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission()
    }
    haptic(10)
    startFocus(pick)
  }

  // Ring geometry
  const R = 130
  const C = 2 * Math.PI * R

  return (
    <div style={meta ? accentStyle(meta.accent) : undefined}>
      <Screen>
        <AppBar title="Lern-Timer" subtitle="Pomodoro 25 / 5" onBack={() => navigate('/mehr')} />

        {/* Ring */}
        <div className="mt-4 flex flex-col items-center">
          <div className="relative h-72 w-72">
            <svg viewBox="0 0 300 300" className="h-full w-full -rotate-90">
              <circle cx="150" cy="150" r={R} fill="none" className="text-surface-2" stroke="currentColor" strokeWidth="14" />
              <circle
                cx="150"
                cy="150"
                r={R}
                fill="none"
                className="text-accent transition-[stroke-dashoffset] duration-1000 ease-linear"
                stroke="currentColor"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - frac)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={cn('mb-1 flex items-center gap-1 text-[13px] font-semibold uppercase tracking-wide', running ? 'text-accent' : 'text-muted')}>
                {(mode === 'break' || mode === 'longbreak') && <Coffee className="h-4 w-4" />}
                {MODE_LABEL[mode]}
              </span>
              <span className="text-[56px] font-bold tabular-nums leading-none">{fmtClock(remain)}</span>
              {meta && <span className="mt-2 text-[14px] text-muted">{meta.emoji} {meta.name}</span>}
            </div>
          </div>

          {/* round dots */}
          <div className="mt-6 flex gap-2">
            {Array.from({ length: ROUNDS_BEFORE_LONG }, (_, i) => (
              <span key={i} className={cn('h-2.5 w-2.5 rounded-full', i < round % ROUNDS_BEFORE_LONG || (round > 0 && round % ROUNDS_BEFORE_LONG === 0) ? 'bg-accent' : 'bg-surface-2')} />
            ))}
          </div>
        </div>

        {/* subject picker (idle only) */}
        {!running && (
          <div className="mt-7">
            <p className="mb-2 px-1 text-[13px] font-medium text-muted">Fach</p>
            <div className="grid grid-cols-3 gap-2">
              {subjectOptions.map((s) => (
                <button key={s.key} onClick={() => setPick(s.key)} className={cn('flex items-center justify-center gap-1.5 rounded-2xl border py-3 text-[14px] font-semibold', pick === s.key ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface')}>
                  <span>{s.emoji}</span>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* control */}
        <div className="mt-7">
          {running ? (
            <Pressable onClick={() => { haptic(10); stop() }} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-4 font-semibold">
              <Square className="h-5 w-5" />
              Stoppen
            </Pressable>
          ) : (
            <Pressable onClick={start} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white">
              <Play className="h-5 w-5" fill="currentColor" />
              Fokus starten
            </Pressable>
          )}
        </div>

        <p className="mt-6 text-center text-[13px] text-muted">
          Heute schon <span className="font-semibold text-text">{todayMinutes(studyLog)} Min</span> gelernt.
        </p>
      </Screen>
    </div>
  )
}
