import { useNavigate } from 'react-router-dom'
import { Flame, RotateCcw, Layers, CalendarClock, CheckSquare, Timer, ChevronRight, Sparkles, FileBarChart, GraduationCap } from 'lucide-react'
import { Screen, AppBar, Card, Pressable, SectionTitle, EmptyState } from '@/components/ui'
import { useLeitner, dueCount } from '@/store/leitner'
import { useQuiz, topicStats } from '@/store/quiz'
import { usePlanner, upcomingTermine, nextSchulaufgabe, daysUntil, dueTodayOrOverdue, isOverdue, TERMIN_LABEL } from '@/store/planner'
import { useTimer, todayMinutes } from '@/store/timer'
import { useActivity, computeStreak } from '@/store/activity'
import { usePath, nextOpenLesson, lessonStatus, type FlatEntry } from '@/store/path'
import { useDrills } from '@/store/drills'
import { drillProgress } from '@/lib/drills'
import { weakestTopic } from '@/lib/masteryCore'
import { unlockedTopics, gateByTopic } from '@/lib/topicGating'
import { getSubject } from '@/content/subjects'
import { getPack, topicName, activeSubjects } from '@/content/packs'
import { useContent } from '@/content/registry'
import { cn } from '@/lib/cn'

function todaySubtitle(): string {
  try {
    return new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
  } catch {
    return 'Heute'
  }
}


export function TodayScreen() {
  const navigate = useNavigate()
  const leitnerCards = useLeitner((s) => s.cards)
  const errorDeck = useQuiz((s) => s.errorDeck)
  const { termine, homework, toggleHomework } = usePlanner()
  const studyLog = useTimer((s) => s.studyLog)
  useContent((s) => s.version)
  const active = activeSubjects()

  const errorDeckCount = Object.keys(errorDeck).length
  const now = Date.now()
  const pathStatus = usePath((s) => s.status)
  const dueCards = active.reduce((sum, s) => {
    const p = getPack(s.key)
    if (!p) return sum
    const unlocked = unlockedTopics(p, (id) => lessonStatus(pathStatus, s.key, id) === 'done')
    return sum + dueCount(gateByTopic(p.flashcards, unlocked), leitnerCards, now)
  }, 0)
  const minutes = todayMinutes(studyLog)
  const activityDays = useActivity((s) => s.days)
  const streak = computeStreak(activityDays)

  const nextTermine = upcomingTermine(termine).slice(0, 3)
  const todoToday = dueTodayOrOverdue(homework).slice(0, 4)

  // "Weiter lernen": nächste offene Pfad-Lesson des zuletzt aktiven Fachs
  // (Fallback: erstes aktives Fach mit offenem Pfad).
  const lastSubject = usePath((s) => s.lastSubject)
  let continueLesson: { subject: string; entry: FlatEntry } | null = null
  const candidates = [
    ...(lastSubject ? [lastSubject] : []),
    ...active.map((s) => s.key).filter((k) => k !== lastSubject),
  ]
  for (const key of candidates) {
    const p = getPack(key)
    if (!p?.path) continue
    const entry = nextOpenLesson(p, pathStatus)
    if (entry) {
      continueLesson = { subject: key, entry }
      break
    }
  }

  // Lernvorschlag vor Klassenarbeiten (ab 10 Tagen vorher) — verlinkt bevorzugt auf offene
  // Drill-Aufgaben (Aufgaben-Training), sonst auf die fälligen Karten.
  const drillStatus = useDrills((s) => s.status)
  const nextSA = nextSchulaufgabe(termine)
  const saDays = nextSA ? daysUntil(nextSA.date) : null
  let saSuggestion: { subject: string; topic: string; due: number; openDrills: number } | null = null
  if (nextSA && saDays != null && saDays <= 10) {
    const pack = getPack(nextSA.subject)
    if (pack && pack.topics.length > 0) {
      // Schwächstes Thema (Quiz-Trefferquote) statt Round-Robin — bevorzugt
      // freigeschaltete Themen (Pfad-Lektion abgeschlossen).
      const unlocked = unlockedTopics(pack, (id) => lessonStatus(pathStatus, nextSA.subject, id) === 'done')
      const candidates = unlocked && unlocked.size > 0 ? unlocked : null
      const topicId =
        weakestTopic(pack, topicStats(useQuiz.getState().history, now), candidates) ?? pack.topics[0].id
      const prog = drillProgress(pack.drills ?? [], drillStatus)
      saSuggestion = {
        subject: nextSA.subject,
        topic: topicId,
        due: dueCount(pack.flashcards, leitnerCards, now),
        openDrills: prog.total - prog.done,
      }
    }
  }

  return (
    <Screen>
      <AppBar
        title="Heute"
        subtitle={todaySubtitle()}
        right={
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5">
            <Flame className="h-4 w-4 text-orange-500" strokeWidth={2.2} />
            <span className="text-sm font-bold tabular-nums">{streak}</span>
          </div>
        }
      />

      {/* Lernvorschlag vor der nächsten Klassenarbeit */}
      {nextSA && saDays != null && saSuggestion && (
        <Pressable
          onClick={() =>
            navigate(
              saSuggestion!.openDrills > 0
                ? `/lernen/${nextSA.subject}/training`
                : `/lernen/${nextSA.subject}/karteikarten`,
            )
          }
          className="mb-4 w-full text-left"
        >
          <Card className="border-accent/25 bg-accent/[0.07]">
            <div className="flex items-center gap-2 text-accent">
              <Sparkles className="h-4 w-4" />
              <p className="text-[13px] font-bold uppercase tracking-wide">
                {getSubject(nextSA.subject)?.name}-Arbeit in {saDays} {saDays === 1 ? 'Tag' : 'Tagen'}
              </p>
            </div>
            <p className="mt-1.5 text-[15px] font-semibold">
              Heute dran: {getPack(nextSA.subject) ? topicName(getPack(nextSA.subject)!, saSuggestion.topic) : ''}
            </p>
            <p className="text-[13px] text-muted">
              {saSuggestion.openDrills > 0
                ? `${saSuggestion.openDrills} ${saSuggestion.openDrills === 1 ? 'Übungsaufgabe' : 'Übungsaufgaben'} offen`
                : saSuggestion.due > 0
                  ? `${saSuggestion.due} fällige Karten`
                  : 'Karten wiederholen'}{' '}
              →
            </p>
          </Card>
        </Pressable>
      )}

      {/* Weiter lernen — nächste offene Pfad-Lesson */}
      {continueLesson && (
        <Pressable
          onClick={() =>
            navigate(
              `/lernen/${continueLesson!.subject}/pfad/${encodeURIComponent(continueLesson!.entry.lesson.id)}`,
            )
          }
          className="mb-4 w-full text-left"
        >
          <Card className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <GraduationCap className="h-6 w-6" strokeWidth={2.1} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium uppercase tracking-wide text-muted">
                Weiter lernen · {getSubject(continueLesson.subject)?.name}
              </p>
              <p className="truncate text-[15px] font-semibold">{continueLesson.entry.lesson.title}</p>
              <p className="truncate text-[12px] text-muted">{continueLesson.entry.unit.title}</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
          </Card>
        </Pressable>
      )}

      {/* Fehler-Deck */}
      <Pressable onClick={() => navigate('/fehler')} className="mb-4 w-full" disabled={errorDeckCount === 0}>
        <Card className="flex items-center gap-4 bg-accent/[0.08] !border-accent/20">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <RotateCcw className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1 text-left">
            <p className="text-[15px] font-semibold">Fehler wiederholen</p>
            <p className="text-[13px] text-muted">
              {errorDeckCount === 0 ? 'Noch keine Fehler gesammelt — gut so!' : `${errorDeckCount} Aufgaben aus deinem Fehler-Deck`}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
        </Card>
      </Pressable>

      <SectionTitle>Fällig heute</SectionTitle>
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Pressable onClick={() => navigate('/lernen')} className="text-left">
          <Card className="p-4">
            <Layers className="mb-2 h-5 w-5 text-accent" strokeWidth={2.2} />
            <p className="text-2xl font-bold tabular-nums">{dueCards}</p>
            <p className="text-[13px] text-muted">Karteikarten</p>
          </Card>
        </Pressable>
        <Pressable onClick={() => navigate('/mehr/timer')} className="text-left">
          <Card className="p-4">
            <Timer className="mb-2 h-5 w-5 text-accent" strokeWidth={2.2} />
            <p className="text-2xl font-bold tabular-nums">
              {minutes}
              <span className="text-base font-medium text-muted"> min</span>
            </p>
            <p className="text-[13px] text-muted">Lernzeit</p>
          </Card>
        </Pressable>
      </div>

      <SectionTitle>Nächste Termine</SectionTitle>
      <div className="mb-6">
        {nextTermine.length === 0 ? (
          <EmptyState icon={<CalendarClock className="h-6 w-6" />} title="Keine Termine eingetragen" hint="Trage Klassenarbeiten und Tests unter Mehr → Termine ein." />
        ) : (
          <div className="space-y-2">
            {nextTermine.map((t) => {
              const d = daysUntil(t.date)
              const meta = getSubject(t.subject)
              return (
                <Pressable key={t.id} onClick={() => navigate('/mehr/termine')} className="w-full text-left">
                  <Card className="flex items-center gap-3 p-3.5">
                    <span className="text-xl">{meta?.emoji}</span>
                    <p className="flex-1 text-[14px] font-medium">
                      {meta?.name}-{TERMIN_LABEL[t.type].split(' ')[0]}
                    </p>
                    <span className={cn('text-[14px] font-bold', d <= 3 ? 'text-accent' : 'text-muted')}>
                      {d === 0 ? 'heute' : d === 1 ? 'morgen' : `in ${d} T.`}
                    </span>
                  </Card>
                </Pressable>
              )
            })}
          </div>
        )}
      </div>

      <SectionTitle>Offene Hausaufgaben</SectionTitle>
      <div className="mb-2">
        {todoToday.length === 0 ? (
          <EmptyState icon={<CheckSquare className="h-6 w-6" />} title="Nichts heute fällig" hint="Neue Hausaufgaben legst du unter Mehr → Hausaufgaben an." />
        ) : (
          <div className="space-y-2">
            {todoToday.map((h) => {
              const over = isOverdue(h)
              const meta = getSubject(h.subject)
              return (
                <div key={h.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5">
                  <button onClick={() => toggleHomework(h.id)} className="h-7 w-7 shrink-0 rounded-lg border-2 border-border" aria-label="erledigt" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{h.text}</p>
                    <p className={cn('text-[12px]', over ? 'font-semibold text-rose-500' : 'text-muted')}>
                      {meta?.name} · {over ? 'überfällig' : 'heute'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Pressable
        onClick={() => navigate('/mehr/report')}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface/50 py-3.5 text-[14px] font-medium text-muted"
      >
        <FileBarChart className="h-4 w-4 text-accent" />
        Lern-Report
      </Pressable>
    </Screen>
  )
}
