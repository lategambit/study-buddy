import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { X, Send, Trash2, SquareDashedMousePointer, Eye, Check, RotateCcw } from 'lucide-react'
import { Pressable } from '@/components/ui'
import { getPhoto, putPhoto, deletePhoto, type PhotoRecord, type OcclusionRect } from '@/lib/db'
import { shareFile } from '@/lib/image'
import { cn } from '@/lib/cn'

type Mode = 'view' | 'edit' | 'quiz'
const clamp = (n: number) => Math.min(1, Math.max(0, n))
let rCounter = 0
const newRectId = () => `r_${Date.now().toString(36)}_${rCounter++}`

export function PhotoViewerScreen() {
  const { subject = '', photoId = '' } = useParams()
  const navigate = useNavigate()
  const [photo, setPhoto] = useState<PhotoRecord | null>(null)
  const [url, setUrl] = useState('')
  const [mode, setMode] = useState<Mode>('view')
  const [rects, setRects] = useState<OcclusionRect[]>([])
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const [zoom, setZoom] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const drawStart = useRef<{ x: number; y: number } | null>(null)
  const [draft, setDraft] = useState<OcclusionRect | null>(null)

  const back = () => navigate(`/lernen/${subject}/fotos`)

  useEffect(() => {
    let u = ''
    getPhoto(photoId).then((p) => {
      if (!p) {
        setPhoto(null)
        return
      }
      setPhoto(p)
      setRects(p.occlusions ?? [])
      u = URL.createObjectURL(p.blob)
      setUrl(u)
    })
    return () => {
      if (u) URL.revokeObjectURL(u)
    }
  }, [photoId])

  async function save(next: OcclusionRect[]) {
    if (!photo) return
    setRects(next)
    await putPhoto({ ...photo, occlusions: next })
  }

  async function onShare() {
    if (!photo) return
    await shareFile(photo.blob, 'study-buddy-foto.jpg', 'Kannst du mir das erklären?')
  }

  async function onDelete() {
    await deletePhoto(photoId)
    back()
  }

  function rel(e: ReactPointerEvent) {
    const r = boxRef.current!.getBoundingClientRect()
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }
  }

  if (photo === null) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-black text-neutral-300">
        <p>Foto nicht gefunden.</p>
        <button onClick={back} className="rounded-2xl bg-accent px-6 py-3 font-semibold text-white">
          Zurück
        </button>
      </div>
    )
  }

  const showOverlay = mode === 'edit' || mode === 'quiz'

  return (
    <div className="flex h-dvh flex-col bg-black text-white">
      {/* top bar */}
      <div className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <button onClick={mode === 'view' ? back : () => setMode('view')} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
          <X className="h-5 w-5" />
        </button>
        <div className="flex-1" />
        {mode === 'view' && (
          <>
            <Pressable onClick={onShare} className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[14px] font-semibold">
              <Send className="h-4 w-4" />
              Teilen
            </Pressable>
            <button onClick={onDelete} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </>
        )}
        {mode === 'edit' && <span className="text-[13px] text-white/70">Rechteck aufziehen · Tippen zum Löschen</span>}
        {mode === 'quiz' && (
          <Pressable onClick={() => setRevealed(new Set())} className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[14px] font-semibold">
            <RotateCcw className="h-4 w-4" />
            Neu
          </Pressable>
        )}
      </div>

      {/* image area */}
      <div className="flex flex-1 items-center justify-center overflow-auto">
        <div
          ref={boxRef}
          className={cn('relative w-full', mode === 'view' && 'flex items-center justify-center')}
          style={mode === 'edit' ? { touchAction: 'none' } : undefined}
          onPointerDown={
            mode === 'edit'
              ? (e) => {
                  const p = rel(e)
                  drawStart.current = p
                  setDraft({ id: newRectId(), x: p.x, y: p.y, w: 0, h: 0 })
                }
              : undefined
          }
          onPointerMove={
            mode === 'edit'
              ? (e) => {
                  if (!drawStart.current) return
                  const p = rel(e)
                  const s = drawStart.current
                  setDraft({
                    id: 'draft',
                    x: Math.min(s.x, p.x),
                    y: Math.min(s.y, p.y),
                    w: Math.abs(p.x - s.x),
                    h: Math.abs(p.y - s.y),
                  })
                }
              : undefined
          }
          onPointerUp={
            mode === 'edit'
              ? () => {
                  if (draft && draft.w > 0.03 && draft.h > 0.03) {
                    void save([...rects, { ...draft, id: newRectId() }])
                  }
                  setDraft(null)
                  drawStart.current = null
                }
              : undefined
          }
        >
          <img
            src={url}
            alt=""
            onDoubleClick={mode === 'view' ? () => setZoom((z) => !z) : undefined}
            className={cn(
              'block select-none',
              mode === 'view'
                ? cn('max-h-[80dvh] w-auto max-w-full object-contain transition-transform', zoom && 'scale-[2]')
                : 'w-full',
            )}
            draggable={false}
          />

          {/* occlusion overlay */}
          {showOverlay &&
            rects.map((r) => {
              const covered = mode === 'edit' || !revealed.has(r.id)
              return (
                <div
                  key={r.id}
                  onClick={
                    mode === 'edit'
                      ? () => void save(rects.filter((x) => x.id !== r.id))
                      : () => setRevealed((s) => new Set(s).add(r.id))
                  }
                  className={cn(
                    'absolute rounded-md transition-opacity',
                    mode === 'edit'
                      ? 'border-2 border-accent bg-accent/30'
                      : covered
                        ? 'cursor-pointer bg-accent shadow-lg'
                        : 'border-2 border-accent/60 bg-transparent',
                  )}
                  style={{
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                  }}
                />
              )
            })}
          {/* draft rect while drawing */}
          {mode === 'edit' && draft && (
            <div
              className="absolute rounded-md border-2 border-accent bg-accent/30"
              style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` }}
            />
          )}
        </div>
      </div>

      {/* bottom toolbar */}
      <div className="pad-safe-bottom flex items-center justify-center gap-2 px-5 pb-4 pt-2">
        {mode === 'view' && (
          <>
            <Pressable
              onClick={() => setMode('edit')}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white/10 py-3.5 font-semibold"
            >
              <SquareDashedMousePointer className="h-5 w-5" />
              Abdecken bearbeiten
            </Pressable>
            {rects.length > 0 && (
              <Pressable
                onClick={() => {
                  setRevealed(new Set())
                  setMode('quiz')
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-semibold text-white"
              >
                <Eye className="h-5 w-5" />
                Abfragen ({rects.length})
              </Pressable>
            )}
          </>
        )}
        {mode === 'edit' && (
          <Pressable onClick={() => setMode('view')} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-semibold text-white">
            <Check className="h-5 w-5" />
            Fertig ({rects.length} {rects.length === 1 ? 'Feld' : 'Felder'})
          </Pressable>
        )}
        {mode === 'quiz' && (
          <p className="text-center text-[13px] text-white/60">
            {revealed.size} / {rects.length} aufgedeckt · tippe die Felder an
          </p>
        )}
      </div>
    </div>
  )
}
