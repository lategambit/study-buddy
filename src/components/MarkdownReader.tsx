import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { X, Type, Highlighter, Trash2, StickyNote } from 'lucide-react'
import { Sheet } from './Sheet'
import { Pressable } from './ui'
import { MD_COMPONENTS } from './markdownComponents'
import { useReader, FONT_STEPS, type ReaderTheme } from '@/store/reader'
import { getSelectionInfo, applyHighlights } from '@/lib/highlight'
import { putHighlight, highlightsForDoc, deleteHighlight, type HighlightRecord } from '@/lib/db'
import { cn } from '@/lib/cn'

const HL_COLORS = ['#fde68a', '#86efac', '#f9a8d4']
const THEMES: Record<ReaderTheme, { bg: string; fg: string; muted: string; bar: string }> = {
  light: { bg: '#fafaf9', fg: '#1c1917', muted: '#78716c', bar: '#ffffff' },
  sepia: { bg: '#f4ecd8', fg: '#433422', muted: '#8a7a5c', bar: '#f8f1e3' },
  dark: { bg: '#101012', fg: '#d6d3d1', muted: '#8a8a8f', bar: '#18181b' },
}

let hlCounter = 0
const newHlId = () => `h_${Date.now().toString(36)}_${hlCounter++}`

export function MarkdownReader({
  docId,
  title,
  content,
  onBack,
}: {
  docId: string
  title: string
  content: string
  onBack: () => void
}) {
  const { fontStep, theme, serif, progress, setFontStep, setTheme, setSerif, setProgress } = useReader()
  const t = THEMES[theme]

  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [highlights, setHighlights] = useState<HighlightRecord[]>([])
  const [sel, setSel] = useState<{ start: number; end: number; text: string } | null>(null)
  const [toolbar, setToolbar] = useState<{ x: number; y: number } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [marksOpen, setMarksOpen] = useState(false)
  const [noteFor, setNoteFor] = useState<HighlightRecord | null>(null)
  const [readPct, setReadPct] = useState(progress[docId] ?? 0)

  // load highlights for this doc
  useEffect(() => {
    let alive = true
    highlightsForDoc(docId).then((h) => alive && setHighlights(h))
    return () => {
      alive = false
    }
  }, [docId])

  // (re)apply highlights after content/highlights/typography changes
  useEffect(() => {
    if (!contentRef.current) return
    applyHighlights(
      contentRef.current,
      highlights.map((h) => ({ id: h.id, start: h.start, end: h.end, color: h.color })),
      (id) => {
        const h = highlights.find((x) => x.id === id)
        if (h) setNoteFor(h)
      },
    )
  }, [highlights, content, fontStep, serif])

  // restore scroll position once per doc
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const saved = useReader.getState().progress[docId] ?? 0
    requestAnimationFrame(() => {
      const max = el.scrollHeight - el.clientHeight
      if (max > 0) el.scrollTop = saved * max
    })
  }, [docId])

  function onScroll() {
    const el = scrollRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    const frac = max > 0 ? el.scrollTop / max : 0
    setReadPct(frac)
    if (toolbar) setToolbar(null)
    if (persistTimer.current) clearTimeout(persistTimer.current)
    persistTimer.current = setTimeout(() => setProgress(docId, frac), 250)
  }

  function onSelect() {
    if (!contentRef.current) return
    const info = getSelectionInfo(contentRef.current)
    if (!info) {
      setSel(null)
      setToolbar(null)
      return
    }
    const range = window.getSelection()?.getRangeAt(0).getBoundingClientRect()
    setSel(info)
    if (range) {
      const x = Math.min(Math.max(range.left + range.width / 2, 90), window.innerWidth - 90)
      setToolbar({ x, y: Math.max(range.top - 8, 64) })
    }
  }

  async function addHighlight(color: string) {
    if (!sel) return
    const rec: HighlightRecord = {
      id: newHlId(),
      docId,
      color,
      text: sel.text,
      start: sel.start,
      end: sel.end,
      createdAt: Date.now(),
    }
    await putHighlight(rec)
    setHighlights(await highlightsForDoc(docId))
    setSel(null)
    setToolbar(null)
    window.getSelection()?.removeAllRanges()
  }

  async function saveNote(note: string) {
    if (!noteFor) return
    await putHighlight({ ...noteFor, note })
    setHighlights(await highlightsForDoc(docId))
    setNoteFor(null)
  }

  async function removeHighlight(id: string) {
    await deleteHighlight(id)
    setHighlights(await highlightsForDoc(docId))
    setNoteFor(null)
  }

  return (
    <div className="flex h-dvh flex-col" style={{ backgroundColor: t.bg, color: t.fg }}>
      {/* top bar */}
      <div
        className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),0.75rem)]"
        style={{ backgroundColor: t.bar }}
      >
        <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-full" style={{ color: t.muted }}>
          <X className="h-5 w-5" />
        </button>
        <p className="flex-1 truncate text-center text-[14px] font-semibold">{title}</p>
        <button onClick={() => setMarksOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-full" style={{ color: t.muted }}>
          <Highlighter className="h-[18px] w-[18px]" />
        </button>
        <button onClick={() => setSettingsOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-full" style={{ color: t.muted }}>
          <Type className="h-[18px] w-[18px]" />
        </button>
      </div>
      {/* progress */}
      <div className="h-0.5 w-full" style={{ backgroundColor: 'rgb(128 128 128 / 0.15)' }}>
        <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${readPct * 100}%` }} />
      </div>

      {/* content */}
      <div ref={scrollRef} onScroll={onScroll} className="no-scrollbar flex-1 overflow-y-auto" onMouseUp={onSelect} onTouchEnd={onSelect}>
        <div
          ref={contentRef}
          className="reader-prose mx-auto max-w-reader px-6 pb-24 pt-6"
          style={{ fontSize: FONT_STEPS[fontStep], fontFamily: serif ? 'Georgia, Cambria, serif' : undefined }}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>{content}</ReactMarkdown>
        </div>
      </div>

      {/* selection toolbar */}
      {toolbar && sel && (
        <div
          className="fixed z-50 flex -translate-x-1/2 -translate-y-full items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-2 shadow-soft-lg"
          style={{ left: toolbar.x, top: toolbar.y }}
        >
          {HL_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => addHighlight(c)}
              className="h-7 w-7 rounded-full border border-black/10"
              style={{ backgroundColor: c }}
              aria-label="markieren"
            />
          ))}
        </div>
      )}

      {/* settings sheet */}
      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Lese-Einstellungen">
        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Schriftgröße</p>
        <div className="mb-5 flex items-center gap-3">
          <button onClick={() => setFontStep(fontStep - 1)} className="flex h-11 flex-1 items-center justify-center rounded-2xl border border-border bg-surface text-[14px] font-bold">
            A−
          </button>
          <span className="w-10 text-center text-[15px] font-semibold tabular-nums">{fontStep + 1}/5</span>
          <button onClick={() => setFontStep(fontStep + 1)} className="flex h-11 flex-1 items-center justify-center rounded-2xl border border-border bg-surface text-[20px] font-bold">
            A+
          </button>
        </div>

        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Thema</p>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {(['light', 'sepia', 'dark'] as ReaderTheme[]).map((th) => (
            <button
              key={th}
              onClick={() => setTheme(th)}
              className={cn('rounded-2xl border-2 py-3 text-[13px] font-semibold capitalize', theme === th ? 'border-accent' : 'border-border')}
              style={{ backgroundColor: THEMES[th].bg, color: THEMES[th].fg }}
            >
              {th === 'light' ? 'Hell' : th === 'sepia' ? 'Sepia' : 'Dunkel'}
            </button>
          ))}
        </div>

        <p className="mb-1.5 px-1 text-[13px] font-medium text-muted">Schriftart</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setSerif(true)} className={cn('rounded-2xl border-2 py-3 text-[15px] font-semibold', serif ? 'border-accent' : 'border-border')} style={{ fontFamily: 'Georgia, serif' }}>
            Serif
          </button>
          <button onClick={() => setSerif(false)} className={cn('rounded-2xl border-2 py-3 text-[15px] font-semibold', !serif ? 'border-accent' : 'border-border')}>
            Sans
          </button>
        </div>
      </Sheet>

      {/* highlights list sheet */}
      <Sheet open={marksOpen} onClose={() => setMarksOpen(false)} title="Meine Markierungen">
        {highlights.length === 0 ? (
          <p className="px-1 pb-6 text-center text-[14px] text-muted">
            Markiere Text im Dokument, um ihn hier zu sammeln.
          </p>
        ) : (
          <div className="space-y-2.5 pb-4">
            {[...highlights]
              .sort((a, b) => a.start - b.start)
              .map((h) => (
                <div key={h.id} className="rounded-2xl border border-border bg-surface p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: h.color }} />
                    <p className="flex-1 text-[14px] leading-snug">{h.text}</p>
                    <button onClick={() => removeHighlight(h.id)} className="text-muted hover:text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {h.note && <p className="mt-2 border-l-2 border-accent/40 pl-2 text-[13px] italic text-muted">{h.note}</p>}
                  <button
                    onClick={() => {
                      setMarksOpen(false)
                      setNoteFor(h)
                    }}
                    className="mt-2 flex items-center gap-1 text-[12px] font-medium text-accent"
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                    {h.note ? 'Notiz bearbeiten' : 'Notiz hinzufügen'}
                  </button>
                </div>
              ))}
          </div>
        )}
      </Sheet>

      {/* note editor sheet */}
      <NoteSheet
        highlight={noteFor}
        onClose={() => setNoteFor(null)}
        onSave={saveNote}
        onDelete={removeHighlight}
      />
    </div>
  )
}

function NoteSheet({
  highlight,
  onClose,
  onSave,
  onDelete,
}: {
  highlight: HighlightRecord | null
  onClose: () => void
  onSave: (note: string) => void
  onDelete: (id: string) => void
}) {
  const [note, setNote] = useState('')
  useEffect(() => {
    setNote(highlight?.note ?? '')
  }, [highlight])

  return (
    <Sheet open={highlight != null} onClose={onClose} title="Notiz">
      {highlight && (
        <>
          <p className="mb-3 rounded-xl px-3 py-2 text-[14px] italic" style={{ backgroundColor: highlight.color, color: '#1c1917' }}>
            {highlight.text}
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Deine Notiz …"
            rows={4}
            className="mb-4 w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-accent"
          />
          <div className="flex gap-3">
            <Pressable onClick={() => onDelete(highlight.id)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface font-semibold text-rose-500">
              <Trash2 className="h-5 w-5" />
              Löschen
            </Pressable>
            <Pressable onClick={() => onSave(note)} className="h-12 flex-1 rounded-2xl bg-accent font-semibold text-white">
              Speichern
            </Pressable>
          </div>
        </>
      )}
    </Sheet>
  )
}
