import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Inbox, FileText, ImageIcon, Trash2, Download, FileJson } from 'lucide-react'
import { Screen, AppBar, EmptyState, Card, Pressable } from '@/components/ui'
import { PackImportPanel } from '@/components/PackImportPanel'
import { saveFileAsDoc, isImage } from '@/lib/import'
import { compressImage } from '@/lib/image'
import { putPhoto } from '@/lib/db'
import { activeSubjects } from '@/content/packs'

const SHARE_CACHE = 'sb-share-inbox'
let importPhotoCounter = 0

function isPackFile(type: string, name: string): boolean {
  return type === 'application/json' || /\.json$/i.test(name)
}

interface SharedItem {
  id: string
  cacheUrl: string
  name: string
  type: string
  blob: Blob
  objUrl: string
  isDoc: boolean
  isPack: boolean
}

export function ImportScreen() {
  const navigate = useNavigate()
  const [items, setItems] = useState<SharedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const subjectOptions = activeSubjects()
  const [subject, setSubject] = useState(subjectOptions[0]?.key ?? 'chemie')
  const [packPanel, setPackPanel] = useState<{ text: string; name: string; cacheUrl: string } | null>(null)
  const urls = useRef<string[]>([])

  async function openPack(it: SharedItem) {
    const text = await it.blob.text()
    setPackPanel({ text, name: it.name, cacheUrl: it.cacheUrl })
  }
  async function removeFromCache(cacheUrl: string) {
    if ('caches' in window) {
      const c = await caches.open(SHARE_CACHE)
      await c.delete(cacheUrl)
    }
  }

  async function loadInbox() {
    setLoading(true)
    try {
      if (!('caches' in window)) {
        setItems([])
        return
      }
      const cache = await caches.open(SHARE_CACHE)
      const reqs = await cache.keys()
      const result: SharedItem[] = []
      for (const req of reqs) {
        const url = new URL(req.url)
        if (!url.pathname.startsWith('/__shared/') || url.pathname === '/__shared/meta') continue
        const res = await cache.match(req)
        if (!res) continue
        const blob = await res.blob()
        const name = decodeURIComponent(res.headers.get('x-filename') || 'Datei')
        const objUrl = URL.createObjectURL(blob)
        urls.current.push(objUrl)
        const pack = isPackFile(blob.type, name)
        result.push({
          id: url.pathname.split('/').pop()!,
          cacheUrl: req.url,
          name,
          type: blob.type,
          blob,
          objUrl,
          isPack: pack,
          isDoc: !pack && !isImage(blob.type, name),
        })
      }
      setItems(result)
    } finally {
      setLoading(false)
    }
  }

  async function importAll() {
    setBusy(true)
    try {
      const cache = await caches.open(SHARE_CACHE)
      let hadDoc = false
      let hadPhoto = false
      for (const it of items) {
        if (it.isPack) continue
        if (it.isDoc) {
          const id = await saveFileAsDoc(it.blob, it.name, it.type)
          if (id) {
            await cache.delete(it.cacheUrl)
            hadDoc = true
          }
        } else {
          const { blob, width, height } = await compressImage(it.blob)
          await putPhoto({
            id: `p_${Date.now().toString(36)}_${importPhotoCounter++}`,
            subject,
            blob,
            width,
            height,
            createdAt: Date.now(),
          })
          await cache.delete(it.cacheUrl)
          hadPhoto = true
        }
      }
      navigate(hadDoc && !hadPhoto ? '/bibliothek' : `/lernen/${subject}/fotos`)
    } finally {
      setBusy(false)
    }
  }

  async function clearInbox() {
    if ('caches' in window) await caches.delete(SHARE_CACHE)
    urls.current.forEach((u) => URL.revokeObjectURL(u))
    urls.current = []
    setItems([])
  }

  useEffect(() => {
    void loadInbox()
    return () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  const packItems = items.filter((x) => x.isPack)
  const mediaItems = items.filter((x) => !x.isPack)
  const docCount = mediaItems.filter((x) => x.isDoc).length
  const photoCount = mediaItems.length - docCount

  if (packPanel) {
    return (
      <Screen>
        <AppBar
          title="Pack importieren"
          subtitle={packPanel.name}
          onBack={() => {
            setPackPanel(null)
            void loadInbox() // nach erfolgreichem Import ist der Cache-Eintrag weg → Liste auffrischen
          }}
        />
        <PackImportPanel
          text={packPanel.text}
          fileName={packPanel.name}
          onImported={() => void removeFromCache(packPanel.cacheUrl)}
          onClose={() => {
            setPackPanel(null)
            void loadInbox()
          }}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <AppBar
        title="Import"
        subtitle="Geteilte Dateien"
        onBack={() => navigate('/')}
        right={
          items.length > 0 ? (
            <Pressable
              onClick={clearInbox}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </Pressable>
          ) : undefined
        }
      />

      {loading ? (
        <p className="px-1 text-[14px] text-muted">Lädt …</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="Inbox leer"
          hint="Teile aus einer anderen App ein Foto oder PDF an Study Buddy — es landet hier."
        />
      ) : (
        <>
          {packItems.length > 0 && (
            <div className="mb-6">
              <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
                Inhalts-Packs
              </p>
              <div className="space-y-2">
                {packItems.map((it) => (
                  <Card key={it.id} className="flex items-center gap-3 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
                      <FileJson className="h-5 w-5" />
                    </div>
                    <p className="min-w-0 flex-1 truncate text-[14px] font-medium">{it.name}</p>
                    <Pressable
                      onClick={() => openPack(it)}
                      className="rounded-full bg-accent px-3.5 py-2 text-[13px] font-semibold text-white"
                    >
                      Importieren
                    </Pressable>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {mediaItems.length > 0 && (
            <>
              {photoCount > 0 && (
                <div className="mb-3 flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-2.5">
                  <span className="text-[14px] text-muted">Fotos zuordnen zu</span>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="ml-auto rounded-lg border border-border bg-surface px-2 py-1 text-[14px] font-semibold outline-none"
                  >
                    {subjectOptions.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <Pressable
                onClick={importAll}
                disabled={busy}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-semibold text-white disabled:opacity-50"
              >
                <Download className="h-5 w-5" />
                Übernehmen
                {docCount > 0 && ` · ${docCount} Dok.`}
                {photoCount > 0 && ` · ${photoCount} ${photoCount === 1 ? 'Foto' : 'Fotos'}`}
              </Pressable>
              <div className="grid grid-cols-2 gap-3">
                {mediaItems.map((it) => (
                  <Card key={it.id} className="overflow-hidden p-0">
                    <div className="flex aspect-[4/3] items-center justify-center bg-surface-2">
                      {it.type.startsWith('image/') ? (
                        <img src={it.objUrl} alt={it.name} className="h-full w-full object-cover" />
                      ) : it.type === 'application/pdf' ? (
                        <FileText className="h-8 w-8 text-muted" />
                      ) : (
                        <ImageIcon className="h-8 w-8 text-muted" />
                      )}
                    </div>
                    <p className="truncate px-3 py-2 text-[12px] text-muted">{it.name}</p>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Screen>
  )
}
