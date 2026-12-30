import type { Components } from 'react-markdown'

// Fremde Markdown-Dateien dürfen nichts nachladen: Ein Bild aus dem Netz würde
// dem Anbieter verraten, wann die Datei geöffnet wird. Darum nur der Alternativtext.
// Er kommt per CSS (::before) und nicht als Text ins Dokument, sonst verschieben
// sich die gespeicherten Zeichenpositionen der Markierungen.
export const MD_COMPONENTS: Components = {
  img: ({ alt }) => {
    const label = `[Bild${alt ? `: ${alt}` : ''}]`
    return <span role="img" aria-label={label} data-label={label} className="before:content-[attr(data-label)]" />
  },
  // Übrige Eigenschaften (id, aria-*, data-*) braucht der Rücksprung aus Fußnoten.
  a: ({ node, children, ...rest }) =>
    rest.href?.startsWith('#') ? (
      <a {...rest}>{children}</a>
    ) : (
      <a {...rest} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
}
