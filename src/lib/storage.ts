// Thin, safe wrappers around localStorage. All keys are namespaced with `sb:`.
// Used for small JSON state (settings, streak, Leitner status, grades, ...).

const PREFIX = 'sb:'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (e) {
    // Quota exceeded or private mode — fail soft.
    console.warn('[storage] save failed', key, e)
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* noop */
  }
}

/** All app-owned localStorage keys (without prefix) — used by the backup export. */
export function allAppKeys(): string[] {
  const keys: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIX)) keys.push(k.slice(PREFIX.length))
    }
  } catch {
    /* noop */
  }
  return keys
}

/** Dump every app-owned key/value as a plain object (for backup). */
export function dumpAll(): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of allAppKeys()) {
    out[key] = load(key, null)
  }
  return out
}

/** Restore a dump produced by dumpAll() (for backup import). */
export function restoreAll(data: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(data)) {
    save(key, value)
  }
}

export const STORAGE_PREFIX = PREFIX
