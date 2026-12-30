import { useEffect, useRef, useState } from 'react'
import { X, ZoomIn, ZoomOut, StickyNote, FileWarning } from 'lucide-react'
import { Sheet } from './Sheet'
import { Pressable } from './ui'
import { useReader } from '@/store/reader'
import { getDocNote, putDocNote } from '@/lib/db'

export function PdfViewer({
  docId,
  title,
  blob,
  onBack,
}: {
  docId: string
  title: string
  blob: Blob
  onBack: () => void
}) {
  // pdfjs ist any-typisiert (lazy import, kein Bundle-Aufschlag im Hauptchunk)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [pdf, setPdf] = useState<any>(null)
  const [numPages, setNumPages] = useState(0)
  const [scale, setScale] = useState(1.1)
  const [page, setPage] = useState(1)
  const [error, setError] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [note, setNote] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const setProgress = useReader((s) => s.setProgress)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist')
        const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
        const data = await blob.arrayBuffer()
        const doc = await pdfjsLib.getDocument({ data }).promise
        if (cancelled) return
        setPdf(doc)
        setNumPages(doc.numPages)
      } catch (e) {
        console.error('[pdf] load failed', e)
        if (!cancelled) setError(true)
      }
    })()
    getDocNote(docId).then((n) => n && setNote(n.note))
    return () => {
      cancelled = true
    }
  }, [docId, blob])

  function onScroll() {
    const el = scrollRef.current
    if (!el || numPages === 0) return
    const max = el.scrollHeight - el.clientHeight
    const frac = max > 0 ? el.scrollTop / max : 0
    setProgress(docId, frac)
    setPage(Math.min(numPages, Math.floor(frac * numPages) + 1))
  }

  if (error) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-neutral-900 px-8 text-center text-neutral-300">
        <FileWarning className="h-10 w-10 text-neutral-500" />
        <p className="font-semibold">PDF konnte nicht geladen werden</p>
        <button onClick={onBack} className="mt-2 rounded-2xl bg-accent px-6 py-3 font-semibold text-white">
          Zurück
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-dvh flex-col bg-neutral-900 text-neutral-200">
      <div className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-400">
          <X className="h-5 w-5" />
        </button>
        <p className="flex-1 truncate text-center text-[14px] font-semibold">{title}</p>
        <button onClick={() => setNoteOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-400">
          <StickyNote className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="no-scrollbar flex-1 overflow-y-auto px-2 pb-24 pt-2">
        {pdf ? (
          Array.from({ length: numPages }, (_, i) => (
            <PdfPage key={i} pdf={pdf} pageNum={i + 1} scale={scale} />
          ))
        ) : (
          <p className="mt-10 text-center text-[14px] text-neutral-500">PDF wird geladen …</p>
        )}
      </div>

      {/* floating zoom + page */}
      <div className="pad-safe-bottom pointer-events-none fixed inset-x-0 bottom-0 flex justify-center pb-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-neutral-800/90 px-2 py-1.5 backdrop-blur">
          <button onClick={() => setScale((s) => Math.max(0.6, s - 0.2))} className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-200">
            <ZoomOut className="h-5 w-5" />
          </button>
          <span className="min-w-[5ch] text-center text-[13px] font-medium tabular-nums">
            {page}/{numPages || '–'}
          </span>
          <button onClick={() => setScale((s) => Math.min(3, s + 0.2))} className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-200">
            <ZoomIn className="h-5 w-5" />
          </button>
        </div>
      </div>

      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title="Notiz zum Dokument">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Deine Notiz zu diesem PDF …"
          rows={5}
          className="mb-4 w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-accent"
        />
        <Pressable
          onClick={async () => {
            await putDocNote({ docId, note, updatedAt: Date.now() })
            setNoteOpen(false)
          }}
          className="w-full rounded-2xl bg-accent py-3.5 font-semibold text-white"
        >
          Speichern
        </Pressable>
      </Sheet>
    </div>
  )
}

function PdfPage({
  pdf,
  pageNum,
  scale,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pdf: any
  pageNum: number
  scale: number
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    let done = false
    const dpr = window.devicePixelRatio || 1
    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries[0].isIntersecting || done) return
        done = true
        try {
          const pageObj = await pdf.getPage(pageNum)
          const viewport = pageObj.getViewport({ scale: scale * dpr })
          const canvas = canvasRef.current
          if (!canvas || cancelled) return
          canvas.width = viewport.width
          canvas.height = viewport.height
          canvas.style.width = `${viewport.width / dpr}px`
          canvas.style.height = `${viewport.height / dpr}px`
          const ctx = canvas.getContext('2d')
          if (ctx) await pageObj.render({ canvasContext: ctx, viewport }).promise
        } catch (e) {
          console.error('[pdf] page render failed', pageNum, e)
        }
      },
      { rootMargin: '400px 0px' },
    )
    if (wrapRef.current) observer.observe(wrapRef.current)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [pdf, pageNum, scale])

  return (
    <div ref={wrapRef} className="mx-auto my-2 flex min-h-[60vh] w-fit max-w-full items-center justify-center rounded-md bg-white shadow-soft">
      <canvas ref={canvasRef} className="max-w-full" />
    </div>
  )
}
