// IndexedDB wrapper (via idb) for binary + bulky data: photos, imported
// documents, highlights and per-document notes. Small JSON state lives in
// localStorage (see storage.ts).

import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ImportRecord } from '@/content/registry'

export interface OcclusionRect {
  id: string
  x: number // 0..1 relative to image width
  y: number // 0..1 relative to image height
  w: number // 0..1
  h: number // 0..1
  label?: string
}

export interface PhotoRecord {
  id: string
  subject: string
  topic?: string
  blob: Blob
  width: number
  height: number
  createdAt: number
  caption?: string
  occlusions?: OcclusionRect[]
}

export type DocFormat = 'pdf' | 'md' | 'txt'

export interface DocRecord {
  id: string
  name: string
  subject?: string
  format: DocFormat
  blob: Blob
  createdAt: number
}

export interface HighlightRecord {
  id: string
  docId: string
  color: string
  text: string
  note?: string
  /** character offsets within the document's plain-text body */
  start: number
  end: number
  createdAt: number
}

export interface DocNoteRecord {
  docId: string
  note: string
  updatedAt: number
}

interface StudyBuddyDB extends DBSchema {
  photos: {
    key: string
    value: PhotoRecord
    indexes: { 'by-subject': string; 'by-created': number }
  }
  docs: {
    key: string
    value: DocRecord
    indexes: { 'by-subject': string; 'by-created': number }
  }
  highlights: {
    key: string
    value: HighlightRecord
    indexes: { 'by-doc': string }
  }
  docNotes: {
    key: string
    value: DocNoteRecord
  }
  imports: {
    key: string
    value: ImportRecord
  }
}

const DB_NAME = 'study-buddy'
const DB_VERSION = 2

let dbPromise: Promise<IDBPDatabase<StudyBuddyDB>> | null = null

export function getDB(): Promise<IDBPDatabase<StudyBuddyDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StudyBuddyDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('photos')) {
          const photos = db.createObjectStore('photos', { keyPath: 'id' })
          photos.createIndex('by-subject', 'subject')
          photos.createIndex('by-created', 'createdAt')
        }
        if (!db.objectStoreNames.contains('docs')) {
          const docs = db.createObjectStore('docs', { keyPath: 'id' })
          docs.createIndex('by-subject', 'subject')
          docs.createIndex('by-created', 'createdAt')
        }
        if (!db.objectStoreNames.contains('highlights')) {
          const hl = db.createObjectStore('highlights', { keyPath: 'id' })
          hl.createIndex('by-doc', 'docId')
        }
        if (!db.objectStoreNames.contains('docNotes')) {
          db.createObjectStore('docNotes', { keyPath: 'docId' })
        }
        if (!db.objectStoreNames.contains('imports')) {
          db.createObjectStore('imports', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

// --- Photos -----------------------------------------------------------------
export async function putPhoto(rec: PhotoRecord): Promise<void> {
  const db = await getDB()
  await db.put('photos', rec)
}
export async function getPhoto(id: string): Promise<PhotoRecord | undefined> {
  const db = await getDB()
  return db.get('photos', id)
}
export async function deletePhoto(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('photos', id)
}
export async function photosBySubject(subject: string): Promise<PhotoRecord[]> {
  const db = await getDB()
  const list = await db.getAllFromIndex('photos', 'by-subject', subject)
  return list.sort((a, b) => b.createdAt - a.createdAt)
}
export async function allPhotos(): Promise<PhotoRecord[]> {
  const db = await getDB()
  const list = await db.getAll('photos')
  return list.sort((a, b) => b.createdAt - a.createdAt)
}

// --- Documents --------------------------------------------------------------
export async function putDoc(rec: DocRecord): Promise<void> {
  const db = await getDB()
  await db.put('docs', rec)
}
export async function getDoc(id: string): Promise<DocRecord | undefined> {
  const db = await getDB()
  return db.get('docs', id)
}
export async function deleteDoc(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('docs', id)
  // cascade: highlights + note
  const hls = await highlightsForDoc(id)
  await Promise.all(hls.map((h) => deleteHighlight(h.id)))
  await db.delete('docNotes', id)
}
export async function allDocs(): Promise<DocRecord[]> {
  const db = await getDB()
  const list = await db.getAll('docs')
  return list.sort((a, b) => b.createdAt - a.createdAt)
}

// --- Highlights -------------------------------------------------------------
export async function putHighlight(rec: HighlightRecord): Promise<void> {
  const db = await getDB()
  await db.put('highlights', rec)
}
export async function deleteHighlight(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('highlights', id)
}
export async function highlightsForDoc(docId: string): Promise<HighlightRecord[]> {
  const db = await getDB()
  const list = await db.getAllFromIndex('highlights', 'by-doc', docId)
  return list.sort((a, b) => a.start - b.start)
}
export async function allHighlights(): Promise<HighlightRecord[]> {
  const db = await getDB()
  return db.getAll('highlights')
}

// --- Document notes ---------------------------------------------------------
export async function putDocNote(rec: DocNoteRecord): Promise<void> {
  const db = await getDB()
  await db.put('docNotes', rec)
}
export async function getDocNote(docId: string): Promise<DocNoteRecord | undefined> {
  const db = await getDB()
  return db.get('docNotes', docId)
}

// --- Importierte Content-Packs -----------------------------------
export async function putImport(rec: ImportRecord): Promise<void> {
  const db = await getDB()
  await db.put('imports', rec)
}
export async function getImport(id: string): Promise<ImportRecord | undefined> {
  const db = await getDB()
  return db.get('imports', id)
}
export async function allImports(): Promise<ImportRecord[]> {
  const db = await getDB()
  const list = await db.getAll('imports')
  return list.sort((a, b) => a.importedAt - b.importedAt)
}
export async function deleteImport(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('imports', id)
}
export async function clearImports(): Promise<void> {
  const db = await getDB()
  await db.clear('imports')
}

// --- Backup helpers ---------------------------------------------------------
export async function exportAllBinary(): Promise<{
  photos: PhotoRecord[]
  docs: DocRecord[]
  highlights: HighlightRecord[]
  docNotes: DocNoteRecord[]
  imports: ImportRecord[]
}> {
  const db = await getDB()
  const [photos, docs, highlights, docNotes, imports] = await Promise.all([
    db.getAll('photos'),
    db.getAll('docs'),
    db.getAll('highlights'),
    db.getAll('docNotes'),
    db.getAll('imports'),
  ])
  return { photos, docs, highlights, docNotes, imports }
}
