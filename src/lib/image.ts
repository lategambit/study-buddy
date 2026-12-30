// Clientseitige Bildkompression: verkleinert auf max. Kantenlänge und kodiert
// als JPEG. Hält Importe klein, damit die App flott bleibt.

export interface CompressedImage {
  blob: Blob
  width: number
  height: number
}

export async function compressImage(
  source: Blob,
  maxEdge = 1600,
  quality = 0.82,
): Promise<CompressedImage> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' })
  } catch {
    bitmap = await createImageBitmap(source)
  }
  let { width, height } = bitmap
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  width = Math.max(1, Math.round(width * scale))
  height = Math.max(1, Math.round(height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close?.()
    return { blob: source, width, height }
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close?.()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality),
  )
  return { blob: blob ?? source, width, height }
}

/** Lädt einen Blob als Object-URL und ruft den Callback mit Aufräumen. */
export function blobUrl(blob: Blob): string {
  return URL.createObjectURL(blob)
}

/** Foto / Datei herunterladen (Fallback wenn Web Share nicht geht). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Bild (oder Datei) via Web Share API teilen. */
export async function shareFile(
  blob: Blob,
  filename: string,
  text?: string,
): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const file = new File([blob], filename, { type: blob.type || 'image/jpeg' })
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
    if (nav.canShare?.({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title: 'Study Buddy', text })
      return 'shared'
    }
  } catch (e) {
    // Abbruch durch Nutzer o. Ä. — kein harter Fehler
    if ((e as Error)?.name === 'AbortError') return 'failed'
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}
