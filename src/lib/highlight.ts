// Offset-basierte Highlights über gerendertem Markdown. Offsets beziehen sich
// auf container.textContent und sind damit nach Reload reproduzierbar.

export interface SelectionInfo {
  start: number
  end: number
  text: string
}

/** Globaler Zeichen-Offset eines (node, offset)-Boundary innerhalb container. */
function globalOffset(container: HTMLElement, node: Node, offset: number): number {
  let total = 0
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  let tn: Node | null

  if (node.nodeType === Node.TEXT_NODE) {
    while ((tn = walker.nextNode())) {
      if (tn === node) return total + offset
      total += (tn.nodeValue ?? '').length
    }
    return total
  }

  // Element-Boundary: liegt vor childNodes[offset].
  const boundary = node.childNodes[offset] ?? null
  while ((tn = walker.nextNode())) {
    if (boundary && !(tn.compareDocumentPosition(boundary) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      return total
    }
    total += (tn.nodeValue ?? '').length
  }
  return total
}

/** Aktuelle Textauswahl innerhalb des Containers als Offsets. */
export function getSelectionInfo(container: HTMLElement): SelectionInfo | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null
  const range = sel.getRangeAt(0)
  if (!container.contains(range.commonAncestorContainer)) return null
  const a = globalOffset(container, range.startContainer, range.startOffset)
  const b = globalOffset(container, range.endContainer, range.endOffset)
  const start = Math.min(a, b)
  const end = Math.max(a, b)
  const text = sel.toString().trim()
  if (end - start < 1 || text.length < 1) return null
  return { start, end, text }
}

export interface AppliedHighlight {
  id: string
  start: number
  end: number
  color: string
}

/** Entfernt alle gesetzten <mark>-Hüllen wieder. */
function clearMarks(container: HTMLElement): void {
  container.querySelectorAll('mark[data-hl]').forEach((m) => {
    const parent = m.parentNode
    if (!parent) return
    while (m.firstChild) parent.insertBefore(m.firstChild, m)
    parent.removeChild(m)
  })
  container.normalize()
}

function wrapRange(container: HTMLElement, hl: AppliedHighlight, onClick?: (id: string) => void): void {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  let pos = 0
  let startNode: Text | null = null
  let startOff = 0
  let endNode: Text | null = null
  let endOff = 0
  let tn: Node | null
  while ((tn = walker.nextNode())) {
    const len = (tn.nodeValue ?? '').length
    if (!startNode && pos + len > hl.start) {
      startNode = tn as Text
      startOff = hl.start - pos
    }
    if (startNode && pos + len >= hl.end) {
      endNode = tn as Text
      endOff = hl.end - pos
      break
    }
    pos += len
  }
  if (!startNode || !endNode) return
  const range = document.createRange()
  try {
    range.setStart(startNode, startOff)
    range.setEnd(endNode, endOff)
  } catch {
    return
  }
  const mark = document.createElement('mark')
  mark.dataset.hl = hl.id
  mark.style.backgroundColor = hl.color
  mark.style.borderRadius = '3px'
  mark.style.padding = '0 1px'
  mark.style.color = '#1c1917' // dunkler Text bleibt auf hellen Markern lesbar
  mark.style.cursor = 'pointer'
  if (onClick) mark.addEventListener('click', () => onClick(hl.id))
  try {
    range.surroundContents(mark)
  } catch {
    const frag = range.extractContents()
    mark.appendChild(frag)
    range.insertNode(mark)
  }
}

/** Wendet alle Highlights an (vorher alte entfernen). In Start-Reihenfolge. */
export function applyHighlights(
  container: HTMLElement,
  highlights: AppliedHighlight[],
  onClick?: (id: string) => void,
): void {
  clearMarks(container)
  for (const hl of [...highlights].sort((a, b) => a.start - b.start)) {
    wrapRange(container, hl, onClick)
  }
}
