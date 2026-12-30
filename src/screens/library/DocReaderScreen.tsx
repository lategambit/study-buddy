import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MarkdownReader } from '@/components/MarkdownReader'
import { PdfViewer } from '@/components/PdfViewer'
import { getBundledDoc } from '@/content/docs'
import { getDoc } from '@/lib/db'

type Loaded =
  | { kind: 'md'; title: string; content: string }
  | { kind: 'pdf'; title: string; blob: Blob }
  | null // not found

export function DocReaderScreen() {
  const { docId = '' } = useParams()
  const id = decodeURIComponent(docId)
  const navigate = useNavigate()
  const [doc, setDoc] = useState<Loaded | undefined>(undefined) // undefined = loading

  useEffect(() => {
    let alive = true
    ;(async () => {
      if (id.startsWith('bundled:')) {
        const bd = getBundledDoc(id)
        if (alive) setDoc(bd ? { kind: 'md', title: bd.title, content: bd.content } : null)
        return
      }
      const rec = await getDoc(id)
      if (!alive) return
      if (!rec) {
        setDoc(null)
        return
      }
      if (rec.format === 'pdf') {
        setDoc({ kind: 'pdf', title: rec.name, blob: rec.blob })
      } else {
        const text = await rec.blob.text()
        if (alive) setDoc({ kind: 'md', title: rec.name, content: text })
      }
    })()
    return () => {
      alive = false
    }
  }, [id])

  const back = () => navigate('/bibliothek')

  if (doc === undefined) {
    return <div className="flex h-dvh items-center justify-center bg-bg text-muted">Lädt …</div>
  }
  if (doc === null) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-bg px-8 text-center">
        <p className="text-muted">Dokument nicht gefunden.</p>
        <button onClick={back} className="rounded-2xl bg-accent px-6 py-3 font-semibold text-white">
          Zur Bibliothek
        </button>
      </div>
    )
  }
  if (doc.kind === 'pdf') {
    return <PdfViewer docId={id} title={doc.title} blob={doc.blob} onBack={back} />
  }
  return <MarkdownReader docId={id} title={doc.title} content={doc.content} onBack={back} />
}
