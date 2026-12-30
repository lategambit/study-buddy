import { putDoc, type DocFormat } from '@/lib/db'

export function detectFormat(name: string, type: string): DocFormat | null {
  const n = name.toLowerCase()
  if (type === 'application/pdf' || n.endsWith('.pdf')) return 'pdf'
  if (type === 'text/markdown' || n.endsWith('.md') || n.endsWith('.markdown')) return 'md'
  if (type.startsWith('text/') || n.endsWith('.txt')) return 'txt'
  return null
}

export function isImage(type: string, name: string): boolean {
  return type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic)$/i.test(name)
}

let counter = 0
export function newDocId(): string {
  return `doc_${Date.now().toString(36)}_${counter++}`
}

/** Speichert eine PDF/MD/TXT-Datei als Dokument in IndexedDB. */
export async function saveFileAsDoc(file: File | Blob, name: string, type: string, subject?: string): Promise<string | null> {
  const format = detectFormat(name, type)
  if (!format) return null
  const id = newDocId()
  await putDoc({
    id,
    name: name.replace(/\.[^.]+$/, ''),
    subject,
    format,
    blob: file,
    createdAt: Date.now(),
  })
  return id
}
