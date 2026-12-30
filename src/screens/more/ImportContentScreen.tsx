import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileJson, Upload, ListChecks } from 'lucide-react'
import { Screen, AppBar, Card, Pressable } from '@/components/ui'
import { PackImportPanel } from '@/components/PackImportPanel'

export function ImportContentScreen() {
  const navigate = useNavigate()
  const [text, setText] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function onFile(file?: File) {
    if (!file) return
    setError(null)
    try {
      const t = await file.text()
      setFileName(file.name)
      setText(t)
    } catch {
      setError('Datei konnte nicht gelesen werden.')
    }
  }

  return (
    <Screen>
      <AppBar
        title="Inhalte importieren"
        onBack={() => navigate('/mehr')}
        right={
          <Pressable
            onClick={() => navigate('/mehr/inhalte')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted"
          >
            <ListChecks className="h-[18px] w-[18px]" />
          </Pressable>
        }
      />

      {text == null ? (
        <>
          <Card className="mb-4 flex gap-3">
            <FileJson className="h-6 w-6 shrink-0 text-accent" />
            <p className="text-[14px] leading-relaxed">
              Importiere ein <strong>Fach-Pack</strong> (Karteikarten, Quiz, Lernpfad) oder ein{' '}
              <strong>Buch-Pack</strong> als <code>.json</code> — ganz ohne neues Deployment. Solche
              Packs erstellst du selbst oder mit einem KI-Assistenten; das Format steht in{' '}
              <code>docs/PACK-SCHEMA.md</code>.
            </p>
          </Card>

          <Pressable
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white"
          >
            <Upload className="h-5 w-5" />
            JSON-Datei wählen
          </Pressable>
          {error && <p className="mt-3 text-center text-[14px] text-rose-500">{error}</p>}

          <p className="mt-6 text-center text-[12px] text-muted">
            Tipp: Du kannst ein Pack auch aus anderen Apps „an Study Buddy" teilen.
          </p>
        </>
      ) : (
        <PackImportPanel
          text={text}
          fileName={fileName}
          onClose={() => {
            setText(null)
            setFileName(undefined)
          }}
        />
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => onFile(e.target.files?.[0])}
      />
    </Screen>
  )
}
