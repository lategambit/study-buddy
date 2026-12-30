import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Upload, ShieldCheck, AlertTriangle } from 'lucide-react'
import { Screen, AppBar, Card, Pressable } from '@/components/ui'
import { exportBackup, importBackup } from '@/lib/backup'
import { downloadBlob } from '@/lib/image'

export function BackupScreen() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onExport() {
    setBusy(true)
    setStatus('Backup wird erstellt …')
    try {
      const zip = await exportBackup()
      const date = new Date().toISOString().slice(0, 10)
      downloadBlob(zip, `study-buddy-backup-${date}.zip`)
      setStatus('Backup heruntergeladen ✓')
    } catch (e) {
      setStatus('Fehler beim Export.')
      console.error(e)
    } finally {
      setBusy(false)
    }
  }

  async function onImport(file: File | undefined) {
    if (!file) return
    if (!confirm('Backup importieren? Der aktuelle Stand wird überschrieben.')) return
    setBusy(true)
    setStatus('Backup wird eingespielt …')
    try {
      await importBackup(file)
      setStatus('Wiederhergestellt. App wird neu geladen …')
      setTimeout(() => location.reload(), 1000)
    } catch (e) {
      setStatus((e as Error).message || 'Fehler beim Import.')
      console.error(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <AppBar title="Backup" subtitle="Sichern & wiederherstellen" onBack={() => navigate('/mehr')} />

      <Card className="mb-4 flex gap-3 bg-accent/[0.06] !border-accent/20">
        <ShieldCheck className="h-6 w-6 shrink-0 text-accent" />
        <p className="text-[14px] leading-relaxed">
          Alle Daten liegen <strong>nur auf diesem Gerät</strong>. Sichere am besten
          <strong> 1× pro Woche</strong> — besonders, sobald Noten drin sind.
        </p>
      </Card>

      <Pressable
        onClick={onExport}
        disabled={busy}
        className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-semibold text-white disabled:opacity-50"
      >
        <Download className="h-5 w-5" />
        Backup exportieren (ZIP)
      </Pressable>

      <Pressable
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-4 font-semibold disabled:opacity-50"
      >
        <Upload className="h-5 w-5" />
        Backup importieren
      </Pressable>
      <input ref={fileRef} type="file" accept=".zip,application/zip" hidden onChange={(e) => onImport(e.target.files?.[0])} />

      {status && <p className="mt-4 text-center text-[14px] text-muted">{status}</p>}

      <div className="mt-6 flex items-start gap-2 px-1 text-[12px] text-muted">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <p>Beim Import werden Lernstand, Noten und importierte Packs ersetzt. Vorhandene Fotos und Dokumente bleiben. Nutze dieselbe ZIP auch, um auf ein neues Gerät umzuziehen.</p>
      </div>
    </Screen>
  )
}
