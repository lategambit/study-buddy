import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, BookOpen, GraduationCap, Sparkles } from 'lucide-react'
import { Card, Pressable } from './ui'
import { analyzePack, commitImport } from '@/lib/packImport'
import type { ImportRecord, ImportSummary } from '@/content/registry'
import { cn } from '@/lib/cn'

function summaryLines(s: ImportSummary): string[] {
  const out: string[] = []
  if (s.topics) out.push(`+${s.topics} ${s.topics === 1 ? 'Thema' : 'Themen'}`)
  if (s.flashcards) out.push(`+${s.flashcards} ${s.flashcards === 1 ? 'Karteikarte' : 'Karteikarten'}`)
  if (s.quiz) out.push(`+${s.quiz} Quiz-${s.quiz === 1 ? 'Aufgabe' : 'Aufgaben'}`)
  if (s.units) out.push(`+${s.units} ${s.units === 1 ? 'Unit' : 'Units'}`)
  if (s.lessons) out.push(`+${s.lessons} ${s.lessons === 1 ? 'Lesson' : 'Lessons'}`)
  if (s.drills) out.push(`+${s.drills} ${s.drills === 1 ? 'Übungsaufgabe' : 'Übungsaufgaben'}`)
  return out
}

export function PackImportPanel({
  text,
  fileName,
  onClose,
  onImported,
}: {
  text: string
  fileName?: string
  onClose: () => void
  onImported?: (rec: ImportRecord) => void
}) {
  const navigate = useNavigate()
  const analysis = useMemo(() => analyzePack(text), [text])
  const [replace, setReplace] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<ImportRecord | null>(null)
  const [commitError, setCommitError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setCommitError(null)
    try {
      const rec = await commitImport(analysis, { fileName, replaceExistingBook: replace })
      setDone(rec)
      onImported?.(rec)
    } catch (e) {
      console.error('[import] commit failed', e)
      setCommitError('Speichern fehlgeschlagen — bitte nochmal versuchen. Es wurde nichts importiert.')
    } finally {
      setBusy(false)
    }
  }

  // --- Erfolg ---
  if (done) {
    const isSubject = done.type === 'subject'
    return (
      <Card className="bg-accent/[0.06] !border-accent/20">
        <div className="flex flex-col items-center py-2 text-center">
          <CheckCircle2 className="mb-3 h-12 w-12 text-accent" />
          <h2 className="text-[18px] font-bold">Importiert!</h2>
          <p className="mt-1 text-[14px] text-muted">{done.name}</p>
          <p className="mt-1 text-[13px] text-muted">{summaryLines(done.summary).join(' · ')}</p>
          <div className="mt-5 flex w-full flex-col gap-2.5">
            <Pressable
              onClick={() => navigate(isSubject ? `/lernen/${done.owned.subject}` : '/bibliothek/buecher')}
              className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white"
            >
              {isSubject ? 'Zum Fach' : 'Zu den Büchern'}
            </Pressable>
            <Pressable onClick={onClose} className="w-full rounded-2xl border border-border bg-surface py-3 font-semibold">
              Fertig
            </Pressable>
          </div>
        </div>
      </Card>
    )
  }

  // --- Fehler ---
  if (!analysis.ok) {
    return (
      <Card className="!border-rose-500/30">
        <div className="mb-3 flex items-center gap-2 text-rose-500">
          <AlertTriangle className="h-5 w-5" />
          <p className="text-[15px] font-bold">Pack kann nicht importiert werden</p>
        </div>
        <ul className="space-y-1.5">
          {analysis.errors.slice(0, 20).map((e, i) => (
            <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-muted">
              <span className="text-rose-500">•</span>
              {e}
            </li>
          ))}
          {analysis.errors.length > 20 && (
            <li className="text-[13px] text-muted">… und {analysis.errors.length - 20} weitere.</li>
          )}
        </ul>
        <Pressable onClick={onClose} className="mt-4 w-full rounded-2xl border border-border bg-surface py-3 font-semibold">
          Schließen
        </Pressable>
      </Card>
    )
  }

  // --- Vorschau ---
  const isSubject = analysis.type === 'subject'
  return (
    <Card>
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/12 text-accent">
          {isSubject ? <GraduationCap className="h-6 w-6" /> : <BookOpen className="h-6 w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold">{analysis.title}</p>
          <p className="text-[12px] text-muted">{isSubject ? 'Fach-Pack' : 'Buch-Pack'}</p>
        </div>
        {isSubject && analysis.isNewSubject && (
          <span className="flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent">
            <Sparkles className="h-3 w-3" />
            Neues Fach
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-surface-2 px-4 py-3">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">Wird hinzugefügt</p>
        <p className="mt-1 text-[15px] font-medium">{summaryLines(analysis.summary!).join(' · ') || 'Inhalte'}</p>
        {!!analysis.unitTitles?.length && (
          <p className="mt-1 text-[13px] text-muted">
            {analysis.unitTitles.length === 1 ? 'Unit' : 'Units'}:{' '}
            {analysis.unitTitles.map((t) => `„${t}“`).join(', ')}
          </p>
        )}
      </div>

      {isSubject && !analysis.isNewSubject && (
        <p className="mt-3 px-1 text-[13px] leading-relaxed text-muted">
          Die Inhalte werden an das bestehende Fach <strong>angehängt</strong>. Dein bisheriger
          Lern-Fortschritt bleibt unberührt; neue Karten starten in Box 1.
        </p>
      )}
      {analysis.slugCollision === 'import' && (
        <button
          onClick={() => setReplace((r) => !r)}
          className={cn(
            'mt-3 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-[14px]',
            replace ? 'border-accent bg-accent/10' : 'border-border bg-surface',
          )}
        >
          <span>Vorhandenen Import ersetzen</span>
          <span className={cn('h-5 w-5 rounded-full border-2', replace ? 'border-accent bg-accent' : 'border-border')} />
        </button>
      )}
      {analysis.slugCollision === 'bundled' && (
        <p className="mt-3 px-1 text-[13px] leading-relaxed text-amber-500">
          Es gibt bereits ein Buch mit diesem Slug. Der Import wird als eigene Kopie hinzugefügt.
        </p>
      )}

      {commitError && (
        <p className="mt-3 flex items-start gap-1.5 px-1 text-[13px] text-rose-500">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {commitError}
        </p>
      )}

      <div className="mt-5 flex gap-3">
        <Pressable onClick={onClose} className="flex-1 rounded-2xl border border-border bg-surface py-3.5 font-semibold">
          Abbrechen
        </Pressable>
        <Pressable
          onClick={confirm}
          disabled={busy}
          className="flex-1 rounded-2xl bg-accent py-3.5 font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Importiere …' : 'Importieren'}
        </Pressable>
      </div>
    </Card>
  )
}
