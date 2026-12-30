import JSZip from 'jszip'
import { dumpAll, restoreAll } from '@/lib/storage'
import {
  exportAllBinary,
  putPhoto,
  putDoc,
  putHighlight,
  putDocNote,
  putImport,
  clearImports,
  type DocFormat,
} from '@/lib/db'

const DOC_EXT: Record<DocFormat, string> = { pdf: 'pdf', md: 'md', txt: 'txt' }
const DOC_MIME: Record<DocFormat, string> = {
  pdf: 'application/pdf',
  md: 'text/markdown',
  txt: 'text/plain',
}

/** Exportiert ALLE Daten (localStorage + IndexedDB-Binärdaten) als eine ZIP. */
export async function exportBackup(): Promise<Blob> {
  const zip = new JSZip()
  const { photos, docs, highlights, docNotes, imports } = await exportAllBinary()

  const manifest = {
    app: 'study-buddy',
    version: 2,
    exportedAt: Date.now(),
    localStorage: dumpAll(),
    photos: photos.map(({ blob, ...meta }) => ({ ...meta, file: `photos/${meta.id}.jpg` })),
    docs: docs.map(({ blob, ...meta }) => ({ ...meta, file: `docs/${meta.id}.${DOC_EXT[meta.format]}` })),
    highlights,
    docNotes,
    imports, // importierte Content-Packs (JSON, keine Binärdateien)
  }

  for (const p of photos) zip.file(`photos/${p.id}.jpg`, p.blob)
  for (const d of docs) zip.file(`docs/${d.id}.${DOC_EXT[d.format]}`, d.blob)
  zip.file('manifest.json', JSON.stringify(manifest, null, 2))

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}

/** Stellt einen Stand aus einer Backup-ZIP wieder her (überschreibt). */
export async function importBackup(file: Blob): Promise<void> {
  const zip = await JSZip.loadAsync(file)
  const manifestFile = zip.file('manifest.json')
  if (!manifestFile) throw new Error('Keine gültige Study-Buddy-Backup-Datei (manifest.json fehlt).')
  const manifest = JSON.parse(await manifestFile.async('string'))

  // localStorage zuerst (Settings, Noten, Streak, …)
  if (manifest.localStorage) restoreAll(manifest.localStorage)

  // Fotos
  for (const p of manifest.photos ?? []) {
    const f = zip.file(p.file)
    if (!f) continue
    const raw = await f.async('blob')
    await putPhoto({
      id: p.id,
      subject: p.subject,
      topic: p.topic,
      width: p.width,
      height: p.height,
      createdAt: p.createdAt,
      caption: p.caption,
      occlusions: p.occlusions,
      blob: new Blob([raw], { type: 'image/jpeg' }),
    })
  }

  // Dokumente
  for (const d of manifest.docs ?? []) {
    const f = zip.file(d.file)
    if (!f) continue
    const raw = await f.async('blob')
    await putDoc({
      id: d.id,
      name: d.name,
      subject: d.subject,
      format: d.format,
      createdAt: d.createdAt,
      blob: new Blob([raw], { type: DOC_MIME[d.format as DocFormat] ?? 'application/octet-stream' }),
    })
  }

  // Highlights + Dokument-Notizen
  for (const h of manifest.highlights ?? []) await putHighlight(h)
  for (const n of manifest.docNotes ?? []) await putDocNote(n)

  // Importierte Content-Packs — JSON direkt im Manifest.
  // Restore = Zustand des Backups: vorhandene Importe werden ERSETZT, nicht
  // gemerged (sonst überlebt ein später hinzugekommenes Pack das Zurückspielen
  // eines älteren Stands).
  await clearImports()
  for (const imp of manifest.imports ?? []) await putImport(imp)
}
