// Gebundelte Lernzettel: alle .md unter src/content/docs/<fach>/ werden beim
// Build eingelesen und in der Bibliothek angezeigt.

const modules = import.meta.glob('./**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export interface BundledDoc {
  id: string // 'bundled:chemie/vom-bau-zur-eigenschaft'
  subject: string
  title: string
  content: string
}

function titleOf(md: string, fallback: string): string {
  const m = md.match(/^#\s+(.+)$/m)
  return m ? m[1].trim() : fallback
}

export const BUNDLED_DOCS: BundledDoc[] = Object.entries(modules)
  .map(([path, content]) => {
    const rel = path.replace(/^\.\//, '').replace(/\.md$/, '')
    const [subject, ...rest] = rel.split('/')
    const slug = rest.join('/') || subject
    return { id: `bundled:${rel}`, subject, title: titleOf(content, slug), content }
  })
  .sort((a, b) => a.title.localeCompare(b.title, 'de'))

export function getBundledDoc(id: string): BundledDoc | undefined {
  return BUNDLED_DOCS.find((d) => d.id === id)
}
