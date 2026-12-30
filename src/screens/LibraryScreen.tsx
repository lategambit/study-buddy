import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, BookOpen, Upload, ChevronRight, FileType } from 'lucide-react'
import { Screen, AppBar, SectionTitle, EmptyState, Pressable, Card, Badge } from '@/components/ui'
import { BUNDLED_DOCS } from '@/content/docs'
import { allDocs, type DocRecord } from '@/lib/db'
import { saveFileAsDoc } from '@/lib/import'
import { useReader, readStatus } from '@/store/reader'
import { getSubject } from '@/content/subjects'

interface DocEntry {
  id: string
  title: string
  subject?: string
  format: 'md' | 'txt' | 'pdf'
}

const STATUS_LABEL = { neu: 'neu', angefangen: 'angefangen', durch: 'durch' } as const

export function LibraryScreen() {
  const navigate = useNavigate()
  const progress = useReader((s) => s.progress)
  const [imported, setImported] = useState<DocRecord[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  async function reload() {
    setImported(await allDocs())
  }
  useEffect(() => {
    void reload()
  }, [])

  async function onFiles(files: FileList | null) {
    if (!files) return
    for (const f of Array.from(files)) await saveFileAsDoc(f, f.name, f.type)
    await reload()
  }

  const docs: DocEntry[] = [
    ...BUNDLED_DOCS.map((d) => ({ id: d.id, title: d.title, subject: d.subject, format: 'md' as const })),
    ...imported.map((d) => ({ id: d.id, title: d.name, subject: d.subject, format: d.format })),
  ]

  // gruppiert nach Fach, je Gruppe angefangene zuerst
  const groups = new Map<string, DocEntry[]>()
  for (const d of docs) {
    const key = d.subject ?? 'sonstige'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(d)
  }
  for (const list of groups.values()) {
    list.sort((a, b) => (progress[b.id] ?? 0) - (progress[a.id] ?? 0))
  }

  return (
    <Screen>
      <AppBar
        title="Bibliothek"
        subtitle="Lesen & wiederholen"
        right={
          <Pressable
            onClick={() => fileRef.current?.click()}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted"
          >
            <Upload className="h-[18px] w-[18px]" />
          </Pressable>
        }
      />
      <input
        ref={fileRef}
        type="file"
        accept=".md,.markdown,.txt,.pdf,application/pdf,text/markdown,text/plain"
        multiple
        hidden
        onChange={(e) => onFiles(e.target.files)}
      />

      <SectionTitle>Bücher</SectionTitle>
      <Pressable onClick={() => navigate('/bibliothek/buecher')} className="mb-7 w-full text-left">
        <Card className="flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/12 text-accent">
            <BookOpen className="h-[22px] w-[22px]" />
          </div>
          <div className="flex-1">
            <p className="text-[15px] font-semibold">Visuelle Karten-Lessons</p>
            <p className="text-[13px] text-muted">Eigene Buch-Packs importieren und durchwischen</p>
          </div>
          <ChevronRight className="h-5 w-5 text-muted" />
        </Card>
      </Pressable>

      <SectionTitle>Dokumente</SectionTitle>
      {docs.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Noch keine Dokumente"
          hint="Tippe oben rechts, um PDF/MD/TXT zu importieren — oder teile sie an Study Buddy."
        />
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([subjectKey, list]) => {
            const meta = getSubject(subjectKey)
            return (
              <div key={subjectKey}>
                <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
                  {meta ? `${meta.emoji} ${meta.name}` : 'Sonstige'}
                </p>
                <div className="space-y-2">
                  {list.map((d) => {
                    const p = progress[d.id] ?? 0
                    const status = readStatus(p)
                    return (
                      <Pressable
                        key={d.id}
                        onClick={() => navigate(`/bibliothek/doc/${encodeURIComponent(d.id)}`)}
                        className="w-full text-left"
                      >
                        <Card className="flex items-center gap-3.5 p-4">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted">
                            <FileType className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] font-semibold">{d.title}</p>
                            <div className="mt-1 flex items-center gap-2">
                              <Badge className="bg-surface-2 uppercase text-muted">{d.format}</Badge>
                              <span className="text-[12px] text-muted">{STATUS_LABEL[status]}</span>
                            </div>
                          </div>
                          {p > 0.02 && p < 0.92 && (
                            <div className="h-8 w-1 overflow-hidden rounded-full bg-surface-2">
                              <div className="w-full bg-accent" style={{ height: `${p * 100}%` }} />
                            </div>
                          )}
                        </Card>
                      </Pressable>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Screen>
  )
}
