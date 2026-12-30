import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { MD_COMPONENTS } from '../src/components/markdownComponents'

const render = (md: string) =>
  renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm], components: MD_COMPONENTS }, md))
const textOf = (html: string) => html.replace(/<[^>]*>/g, '')

test('Reader: Bilder werden nicht geladen und verschieben den Text nicht', () => {
  const html = render('Vor ![Pixel](https://example.com/p.png) nach')
  assert.ok(!html.includes('<img') && !html.includes('example.com'))
  assert.match(html, /data-label="\[Bild: Pixel\]"/)
  // Markierungen speichern Zeichenpositionen im Text: Das Bild darf nicht mitzählen.
  assert.equal(textOf(html), 'Vor  nach')
})

test('Reader: Fußnoten haben Ziele für Hin- und Rücksprung', () => {
  const html = render('Text[^1]\n\n[^1]: Notiz')
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])
  assert.equal(targets.length, 2)
  for (const id of targets) assert.ok(html.includes(`id="${id}"`), `Ziel ${id} fehlt`)
})

test('Reader: Links nach außen öffnen getrennt und ohne Absender', () => {
  assert.match(render('[Link](https://example.com)'), /target="_blank" rel="noopener noreferrer"/)
})
