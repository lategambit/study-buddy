import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Layers, ListChecks, Camera, Sparkles, ChevronRight, Check, Play, Lock, CircleDashed, ClipboardList } from 'lucide-react'
import { motion } from 'framer-motion'
import { Screen, AppBar, Card, Pressable, Badge, SectionTitle } from '@/components/ui'
import { Sheet } from '@/components/Sheet'
import { getSubject } from '@/content/subjects'
import { getPack } from '@/content/packs'
import { useLeitner, dueCount } from '@/store/leitner'
import { useDrills } from '@/store/drills'
import { drillProgress } from '@/lib/drills'
import {
  usePath,
  flatLessons,
  lessonStatus,
  isUnlocked,
  nextOpenLesson,
  type FlatEntry,
} from '@/store/path'
import type { ContentPack } from '@/content/schema'
import { accentStyle } from '@/lib/color'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

interface ModuleRowProps {
  icon: typeof Layers
  title: string
  subtitle: string
  onClick: () => void
  badge?: number
}

function ModuleRow({ icon: Icon, title, subtitle, onClick, badge }: ModuleRowProps) {
  return (
    <Pressable onClick={onClick} className="w-full text-left">
      <Card className="flex items-center gap-4 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/12 text-accent">
          <Icon className="h-[22px] w-[22px]" strokeWidth={2.1} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{title}</p>
          <p className="text-[13px] text-muted">{subtitle}</p>
        </div>
        {badge != null && badge > 0 && <Badge className="bg-accent/15 text-accent">{badge} fällig</Badge>}
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
      </Card>
    </Pressable>
  )
}

type StationState = 'done' | 'current' | 'open' | 'locked' | 'idle'

function Station({
  entry,
  state,
  isLastInUnit,
  onPress,
  onSkip,
}: {
  entry: FlatEntry
  state: StationState
  isLastInUnit: boolean
  onPress: () => void
  onSkip?: () => void
}) {
  return (
    <div className="relative pl-14">
      {/* Verbindungslinie zur nächsten Station */}
      {!isLastInUnit && <div className="absolute bottom-0 left-[21px] top-12 w-px bg-border" />}

      {/* Kreis */}
      <div className="absolute left-0 top-0.5">
        <div
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors',
            state === 'done' && 'border-accent bg-accent text-white',
            state === 'current' &&
              'border-accent bg-accent/12 text-accent shadow-[0_0_0_5px_rgb(var(--accent)/0.12)]',
            state === 'open' && 'border-accent/45 bg-surface text-accent',
            (state === 'locked' || state === 'idle') && 'border-border bg-surface-2 text-muted',
          )}
        >
          {state === 'done' && (
            <motion.span
              key="done"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            >
              <Check className="h-5 w-5" strokeWidth={3} />
            </motion.span>
          )}
          {state === 'current' && <Play className="h-[18px] w-[18px]" fill="currentColor" />}
          {state === 'open' && <CircleDashed className="h-5 w-5" strokeWidth={2.2} />}
          {state === 'locked' && <Lock className="h-4 w-4" />}
          {state === 'idle' && <span className="text-[13px] font-bold">{entry.index + 1}</span>}
        </div>
      </div>

      {/* Inhalt — Skip-Link als Geschwister-Element (kein button im button) */}
      <div className="pb-6">
        <Pressable onClick={onPress} withHaptic={state !== 'locked'} className="block w-full text-left">
          <p className={cn('text-[15px] font-semibold leading-snug', state === 'locked' && 'text-muted')}>
            {entry.lesson.title}
          </p>
          <p className="mt-0.5 text-[12px] text-muted">
            {entry.lesson.cards.length} Karten
            {state === 'done' && ' · abgeschlossen'}
            {state === 'open' && ' · offen (übersprungen)'}
          </p>
        </Pressable>
        {state === 'current' && onSkip && (
          <button
            onClick={() => {
              haptic(8)
              onSkip()
            }}
            className="mt-1 text-[12px] font-medium text-muted underline underline-offset-2"
          >
            Überspringen
          </button>
        )}
      </div>
    </div>
  )
}

function LearnPath({ pack, subject }: { pack: ContentPack; subject: string }) {
  const navigate = useNavigate()
  const status = usePath((s) => s.status)
  const markSkipped = usePath((s) => s.markSkipped)
  const [skipTarget, setSkipTarget] = useState<FlatEntry | null>(null)

  const flat = flatLessons(pack)
  const next = nextOpenLesson(pack, status)

  function stateOf(entry: FlatEntry): StationState {
    const st = lessonStatus(status, subject, entry.lesson.id)
    if (st === 'done') return 'done'
    if (next && entry.lesson.id === next.lesson.id) return 'current'
    if (st === 'skipped') return 'open'
    return isUnlocked(flat, status, subject, entry.index) ? 'idle' : 'locked'
  }

  function open(entry: FlatEntry) {
    const state = stateOf(entry)
    if (state === 'locked') {
      setSkipTarget(entry)
      return
    }
    navigate(`/lernen/${subject}/pfad/${encodeURIComponent(entry.lesson.id)}`)
  }

  function confirmSkipTo(target: FlatEntry) {
    // alle unbearbeiteten Lessons davor als übersprungen markieren (bleiben offen)
    for (let i = 0; i < target.index; i++) {
      const l = flat[i].lesson
      if (!lessonStatus(usePath.getState().status, subject, l.id)) markSkipped(subject, l.id)
    }
    setSkipTarget(null)
    navigate(`/lernen/${subject}/pfad/${encodeURIComponent(target.lesson.id)}`)
  }

  return (
    <div>
      {pack.path!.units.map((unit) => (
        <section key={unit.id} className="mb-2">
          <p className="mb-4 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
            {unit.title}
          </p>
          {unit.lessons.map((lesson, li) => {
            const entry = flat.find((f) => f.lesson.id === lesson.id)!
            return (
              <Station
                key={lesson.id}
                entry={entry}
                state={stateOf(entry)}
                isLastInUnit={li === unit.lessons.length - 1}
                onPress={() => open(entry)}
                onSkip={() => markSkipped(subject, lesson.id)}
              />
            )
          })}
        </section>
      ))}

      <Sheet open={skipTarget != null} onClose={() => setSkipTarget(null)} title="Hier einsteigen?">
        {skipTarget && (
          <>
            <p className="mb-5 px-1 text-[14px] leading-relaxed text-muted">
              „{skipTarget.lesson.title}“ ist noch gesperrt. Du kannst trotzdem hier einsteigen —
              zum Beispiel, wenn ihr in der Schule schon weiter seid. Die Lessons davor bleiben als
              offen markiert.
            </p>
            <div className="flex flex-col gap-2.5 pb-2">
              <Pressable
                onClick={() => confirmSkipTo(skipTarget)}
                className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white"
              >
                Hier einsteigen
              </Pressable>
              <Pressable
                onClick={() => setSkipTarget(null)}
                className="w-full rounded-2xl border border-border bg-surface py-3.5 font-semibold"
              >
                Abbrechen
              </Pressable>
            </div>
          </>
        )}
      </Sheet>
    </div>
  )
}

export function SubjectScreen() {
  const { subject = '' } = useParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const leitnerCards = useLeitner((s) => s.cards)
  const drillStatus = useDrills((s) => s.status)
  const pathStatus = usePath((s) => s.status)
  const pack = getPack(subject)
  const due = pack ? dueCount(pack.flashcards, leitnerCards, Date.now()) : 0
  const drills = pack?.drills ?? []
  const drillProg = drillProgress(drills, drillStatus)

  if (!meta) {
    return (
      <Screen>
        <AppBar title="Fach" onBack={() => navigate('/lernen')} />
        <p className="text-muted">Dieses Fach gibt es nicht.</p>
      </Screen>
    )
  }

  const hasPath = !!pack?.path && pack.path.units.length > 0
  const nextLesson = hasPath && pack ? nextOpenLesson(pack, pathStatus) : null

  return (
    <div style={accentStyle(meta.accent)} className="min-h-dvh">
      <Screen>
        <AppBar title={meta.name} subtitle={`${meta.emoji} Fach`} onBack={() => navigate('/lernen')} />

        {/* Hero: die Lern-Reise führt — „Weiter lernen“ als erste Aktion */}
        {hasPath && pack && nextLesson && (
          <Pressable
            onClick={() => navigate(`/lernen/${subject}/pfad/${encodeURIComponent(nextLesson.lesson.id)}`)}
            className="mb-7 w-full text-left"
          >
            <Card className="!border-accent/25 bg-accent/[0.07] p-5">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-accent">Weiter lernen</p>
              <p className="mt-1 text-[20px] font-bold leading-snug">{nextLesson.lesson.title}</p>
              <p className="mt-0.5 text-[13px] text-muted">
                {nextLesson.unit.title} · {nextLesson.lesson.cards.length} Karten
              </p>
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-semibold text-white">
                <Play className="h-[18px] w-[18px]" fill="currentColor" />
                Lektion starten
              </div>
            </Card>
          </Pressable>
        )}
        {hasPath && pack && !nextLesson && (
          <Card className="mb-7 !border-accent/25 bg-accent/[0.07] p-5 text-center">
            <p className="text-2xl">🎉</p>
            <p className="mt-1 text-[16px] font-semibold">Lernpfad abgeschlossen!</p>
            <p className="text-[13px] text-muted">Halte den Stoff mit den Übungen unten frisch.</p>
          </Card>
        )}

        {/* Lernpfad-Übersicht */}
        {hasPath && pack && (
          <div className="mb-7">
            <SectionTitle>Dein Lernpfad</SectionTitle>
            <LearnPath pack={pack} subject={subject} />
          </div>
        )}

        {/* Übungsaufgaben auf Papier */}
        {drills.length > 0 && (
          <>
            <SectionTitle>Aufgaben-Training</SectionTitle>
            <Pressable onClick={() => navigate(`/lernen/${subject}/training`)} className="mb-7 w-full text-left">
              <Card className="bg-accent/[0.07] !border-accent/20 p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                    <ClipboardList className="h-[22px] w-[22px]" strokeWidth={2.1} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">Übungsaufgaben auf Papier</p>
                    <p className="text-[13px] text-muted">
                      {drillProg.done} von {drillProg.total} gemacht
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${drillProg.total ? (drillProg.done / drillProg.total) * 100 : 0}%` }}
                  />
                </div>
              </Card>
            </Pressable>
          </>
        )}

        <SectionTitle>{hasPath ? 'Üben & Wiederholen' : 'Module'}</SectionTitle>
        <div className="space-y-3">
          <ModuleRow
            icon={Layers}
            title="Karteikarten"
            subtitle="Gelerntes mit dem Leitner-System festigen"
            badge={due}
            onClick={() => navigate(`/lernen/${subject}/karteikarten`)}
          />
          <ModuleRow
            icon={ListChecks}
            title="Quiz"
            subtitle="Kurz testen — mit Sofort-Erklärung"
            onClick={() => navigate(`/lernen/${subject}/quiz`)}
          />
          <ModuleRow
            icon={Camera}
            title="Fotos"
            subtitle="Tafelbilder & Skizzen, Abdeck-Modus"
            onClick={() => navigate(`/lernen/${subject}/fotos`)}
          />
        </div>

        <Pressable
          onClick={() => navigate('/bibliothek/buecher/lern-guide')}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface/50 px-4 py-3 text-[14px] font-medium text-muted"
        >
          <Sparkles className="h-4 w-4 text-accent" />
          So lernst du {meta.name} am effektivsten
        </Pressable>
      </Screen>
    </div>
  )
}
