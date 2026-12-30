import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateSubjectPack, validateBookPack, detectPackType } from '../src/lib/validatePack'
import { VISUALS, INTERACTIVE_VISUALS } from '../src/content/books/visuals'

// docs/PACK-SCHEMA.md beschreibt das Import-Format. Diese Tests stellen sicher, dass die Doku nicht vom Validator
// wegdriftet: alle vollständigen JSON-Beispiele müssen real importierbar sein.

const doc = readFileSync(new URL('../docs/PACK-SCHEMA.md', import.meta.url), 'utf8')

/* eslint-disable @typescript-eslint/no-explicit-any */
function jsonBlocks(md: string): any[] {
  const out: any[] = []
  const re = /```json\n([\s\S]*?)```/g
  let m: RegExpExecArray | null
  while ((m = re.exec(md))) {
    try {
      out.push(JSON.parse(m[1]))
    } catch {
      // Snippet-Blöcke (einzelne Objekte mit Kommentaren o. Ä.) überspringen —
      // aber ein nicht parsebarer VOLLSTÄNDIGER Pack-Block würde unten fehlen.
    }
  }
  return out
}

const blocks = jsonBlocks(doc)
const subjectPacks = blocks.filter((b) => detectPackType(b) === 'subject')
const bookPacks = blocks.filter((b) => detectPackType(b) === 'book')

test('PACK-SCHEMA.md enthält die versprochenen Voll-Beispiele', () => {
  // 4.1 (Fach minimal), 4.2 (Fach mit Pfad-Lesson), 4.3 (Buch)
  assert.ok(subjectPacks.length >= 2, `nur ${subjectPacks.length} Fach-Pack-Beispiele gefunden`)
  assert.ok(bookPacks.length >= 1, `kein Buch-Pack-Beispiel gefunden`)
})

test('alle Fach-Pack-Beispiele der Doku bestehen den echten Validator', () => {
  for (const p of subjectPacks) {
    const errors = validateSubjectPack(p, {})
    assert.deepEqual(errors, [], `Beispiel "${p.subject}":\n${errors.join('\n')}`)
  }
})

test('das Buch-Pack-Beispiel der Doku besteht den echten Validator', () => {
  for (const b of bookPacks) {
    const errors = validateBookPack(b)
    assert.deepEqual(errors, [], `Beispiel "${b.slug}":\n${errors.join('\n')}`)
  }
})

test('die in der Doku gelisteten visual-IDs existieren exakt in der Registry', () => {
  const section = doc.match(/## 3\) Verfügbare `visual`-IDs[\s\S]*?---/)?.[0] ?? ''
  const listed = [...section.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]).filter((s) => s !== 'visual')
  assert.ok(listed.length >= 10, 'Visual-Liste nicht gefunden')
  const known = new Set([...Object.keys(VISUALS), ...Object.keys(INTERACTIVE_VISUALS)])
  for (const id of listed) {
    assert.ok(known.has(id), `Doku listet Visual "${id}", das es nicht gibt`)
  }
  for (const id of known) {
    assert.ok(listed.includes(id), `Visual "${id}" existiert, fehlt aber in der Doku`)
  }
})
