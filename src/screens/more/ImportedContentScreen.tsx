import { useNavigate } from 'react-router-dom'
import { Trash2, Plus, PackageOpen, GraduationCap, BookOpen } from 'lucide-react'
import { Screen, AppBar, Card, Pressable, EmptyState } from '@/components/ui'
import { useContent, type ImportSummary } from '@/content/registry'
import { deleteImportFull } from '@/lib/packImport'

function summaryText(s: ImportSummary): string {
  const parts: string[] = []
  if (s.flashcards) parts.push(`${s.flashcards} Karten`)
  if (s.quiz) parts.push(`${s.quiz} Quiz`)
  if (s.lessons) parts.push(`${s.lessons} Lessons`)
  if (s.drills) parts.push(`${s.drills} Drills`)
  return parts.join(' · ') || 'Inhalte'
}

function fmtDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch {
    return ''
  }
}

export function ImportedContentScreen() {
  const navigate = useNavigate()
  const imports = useContent((s) => s.imports)

  async function remove(id: string, name: string) {
    if (!confirm(`„${name}" entfernen?\n\nDie importierten Inhalte und der zugehörige Lern-Fortschritt werden gelöscht. Der gebündelte Inhalt bleibt unberührt.`))
      return
    await deleteImportFull(id)
  }

  return (
    <Screen>
      <AppBar
        title="Importierte Inhalte"
        onBack={() => navigate('/mehr')}
        right={
          <Pressable
            onClick={() => navigate('/mehr/import-inhalt')}
            className="flex h-9 items-center gap-1 rounded-full bg-accent px-3 text-[14px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Import
          </Pressable>
        }
      />

      {imports.length === 0 ? (
        <EmptyState
          icon={<PackageOpen className="h-6 w-6" />}
          title="Noch nichts importiert"
          hint="Importiere ein Fach- oder Buch-Pack als JSON — es erscheint dann hier zur Verwaltung."
        />
      ) : (
        <div className="space-y-2">
          {imports.map((imp) => (
            <Card key={imp.id} className="flex items-center gap-3.5 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
                {imp.type === 'subject' ? <GraduationCap className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{imp.name}</p>
                <p className="text-[12px] text-muted">
                  {summaryText(imp.summary)} · {fmtDate(imp.importedAt)}
                </p>
              </div>
              <button
                onClick={() => remove(imp.id, imp.name)}
                className="text-muted hover:text-rose-500"
                aria-label="Import löschen"
              >
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </Card>
          ))}
        </div>
      )}
    </Screen>
  )
}
