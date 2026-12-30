import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Camera, ImagePlus, Plus, EyeOff } from 'lucide-react'
import { Screen, AppBar, EmptyState, Pressable } from '@/components/ui'
import { Sheet } from '@/components/Sheet'
import { getSubject } from '@/content/subjects'
import { photosBySubject, putPhoto, type PhotoRecord } from '@/lib/db'
import { compressImage } from '@/lib/image'
import { accentStyle } from '@/lib/color'

let pCounter = 0
const newPhotoId = () => `p_${Date.now().toString(36)}_${pCounter++}`

export function PhotosScreen() {
  const { subject = '' } = useParams()
  const navigate = useNavigate()
  const meta = getSubject(subject)
  const [photos, setPhotos] = useState<PhotoRecord[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [sheetOpen, setSheetOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const camRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const urlList = useRef<string[]>([])

  async function reload() {
    const list = await photosBySubject(subject)
    urlList.current.forEach((u) => URL.revokeObjectURL(u))
    urlList.current = []
    const map: Record<string, string> = {}
    for (const p of list) {
      const u = URL.createObjectURL(p.blob)
      urlList.current.push(u)
      map[p.id] = u
    }
    setUrls(map)
    setPhotos(list)
  }

  useEffect(() => {
    void reload()
    return () => urlList.current.forEach((u) => URL.revokeObjectURL(u))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject])

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    setSheetOpen(false)
    try {
      for (const f of Array.from(files)) {
        if (!f.type.startsWith('image/')) continue
        const { blob, width, height } = await compressImage(f)
        await putPhoto({
          id: newPhotoId(),
          subject,
          blob,
          width,
          height,
          createdAt: Date.now(),
        })
      }
      await reload()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={meta ? accentStyle(meta.accent) : undefined}>
      <Screen>
        <AppBar
          title="Fotos"
          subtitle={meta ? `${meta.emoji} ${meta.name}` : undefined}
          onBack={() => navigate(`/lernen/${subject}`)}
          right={
            <Pressable
              onClick={() => setSheetOpen(true)}
              className="flex h-9 items-center gap-1 rounded-full bg-accent px-3 text-[14px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Foto
            </Pressable>
          }
        />

        {busy && <p className="mb-3 px-1 text-[13px] text-muted">Wird verarbeitet …</p>}

        {photos.length === 0 && !busy ? (
          <EmptyState
            icon={<Camera className="h-6 w-6" />}
            title="Noch keine Fotos"
            hint="Fotografiere Tafelbilder oder Skizzen — für die Galerie und den Abdeck-Modus."
          />
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {photos.map((p) => (
              <Pressable
                key={p.id}
                onClick={() => navigate(`/lernen/${subject}/fotos/${p.id}`)}
                withHaptic={false}
                className="relative aspect-square overflow-hidden rounded-xl"
              >
                <img src={urls[p.id]} alt="" className="h-full w-full object-cover" />
                {p.occlusions && p.occlusions.length > 0 && (
                  <div className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white">
                    <EyeOff className="h-3 w-3" />
                  </div>
                )}
              </Pressable>
            ))}
          </div>
        )}
      </Screen>

      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFiles(e.target.files)} />
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Foto hinzufügen">
        <div className="space-y-2.5 pb-2">
          <Pressable
            onClick={() => camRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 text-left"
          >
            <Camera className="h-5 w-5 text-accent" />
            <span className="font-semibold">Foto aufnehmen</span>
          </Pressable>
          <Pressable
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 text-left"
          >
            <ImagePlus className="h-5 w-5 text-accent" />
            <span className="font-semibold">Aus Dateien wählen</span>
          </Pressable>
        </div>
      </Sheet>
    </div>
  )
}
