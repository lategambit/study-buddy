// Central subject registry. `active` = a learning content pack exists today
// (Karteikarten/Quiz). The grade tracker can use any subject regardless.

export interface SubjectMeta {
  key: string
  name: string
  emoji: string
  /** accent color (hex) — the single accent used across that subject's screens */
  accent: string
  /** default: does this subject usually have big written exams (Klassenarbeiten)? */
  defaultSchulaufgaben: boolean
  /** a Karteikarten/Quiz content pack ships for this subject */
  active: boolean
}

export const SUBJECTS: SubjectMeta[] = [
  { key: 'mathe', name: 'Mathe', emoji: '📐', accent: '#3b82f6', defaultSchulaufgaben: true, active: true },
  { key: 'chemie', name: 'Chemie', emoji: '🧪', accent: '#10b981', defaultSchulaufgaben: true, active: true },
  { key: 'englisch', name: 'Englisch', emoji: '🇬🇧', accent: '#8b5cf6', defaultSchulaufgaben: true, active: true },
  { key: 'deutsch', name: 'Deutsch', emoji: '📖', accent: '#ef4444', defaultSchulaufgaben: true, active: true },
  { key: 'latein', name: 'Latein', emoji: '🏛️', accent: '#d97706', defaultSchulaufgaben: true, active: false },
  { key: 'franzoesisch', name: 'Französisch', emoji: '🥖', accent: '#ec4899', defaultSchulaufgaben: true, active: false },
  { key: 'physik', name: 'Physik', emoji: '🔭', accent: '#06b6d4', defaultSchulaufgaben: false, active: false },
  { key: 'biologie', name: 'Biologie', emoji: '🧬', accent: '#22c55e', defaultSchulaufgaben: false, active: false },
  { key: 'geschichte', name: 'Geschichte', emoji: '📜', accent: '#f97316', defaultSchulaufgaben: false, active: false },
  { key: 'geographie', name: 'Geographie', emoji: '🌍', accent: '#14b8a6', defaultSchulaufgaben: false, active: false },
  { key: 'ethik', name: 'Ethik / Religion', emoji: '🕊️', accent: '#64748b', defaultSchulaufgaben: false, active: false },
  { key: 'informatik', name: 'Informatik', emoji: '💻', accent: '#6366f1', defaultSchulaufgaben: false, active: false },
  { key: 'sport', name: 'Sport', emoji: '⚽', accent: '#84cc16', defaultSchulaufgaben: false, active: false },
  { key: 'musikkunst', name: 'Musik / Kunst', emoji: '🎨', accent: '#d946ef', defaultSchulaufgaben: false, active: false },
]

const SUBJECT_MAP: Record<string, SubjectMeta> = Object.fromEntries(
  SUBJECTS.map((s) => [s.key, s]),
)

// Laufzeit-Fächer aus importierten Packs: Metadaten für Fächer,
// die nicht in der statischen Registry stehen. Wird von der Content-Registry
// beim Merge der Importe gesetzt.
const runtimeSubjects: Record<string, SubjectMeta> = {}

export function registerRuntimeSubject(meta: SubjectMeta): void {
  runtimeSubjects[meta.key] = meta
}
export function clearRuntimeSubjects(): void {
  for (const k of Object.keys(runtimeSubjects)) delete runtimeSubjects[k]
}

export function getSubject(key: string): SubjectMeta | undefined {
  if (Object.hasOwn(SUBJECT_MAP, key)) return SUBJECT_MAP[key]
  return Object.hasOwn(runtimeSubjects, key) ? runtimeSubjects[key] : undefined
}

export function subjectName(key: string): string {
  return getSubject(key)?.name ?? key
}

export function subjectAccent(key: string): string {
  return getSubject(key)?.accent ?? '#6366f1'
}

/** Subjects that ship a learning content pack (Lern-Tab, active). */
export const ACTIVE_SUBJECTS = SUBJECTS.filter((s) => s.active)

/** The default set pre-checked in the onboarding "Deine Fächer" screen. */
export const ONBOARDING_DEFAULT_KEYS = SUBJECTS.map((s) => s.key)
