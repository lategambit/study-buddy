// Generates the PWA icon set from an inline SVG (a graduation cap on an
// indigo→violet gradient). Run: `npm run icons`. Output goes to /public.
import sharp from 'sharp'
import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pub = path.join(root, 'public')

/** Build the icon SVG. `radius` rounds the bg (0 = full-bleed for maskable),
 *  `scale` shrinks the glyph about the center (for maskable safe-zone). */
function svg({ size = 512, radius = 112, scale = 1 } = {}) {
  const t = `translate(256 256) scale(${scale}) translate(-256 -256)`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6366f1"/>
      <stop offset="1" stop-color="#8b5cf6"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="512" height="512" rx="${radius}" fill="url(#g)"/>
  <g transform="${t}">
    <path d="M196 232 L316 232 L316 290 C316 304 196 304 196 290 Z" fill="#ffffff" fill-opacity="0.9"/>
    <path d="M256 150 L404 214 L256 278 L108 214 Z" fill="#ffffff"/>
    <circle cx="256" cy="214" r="9" fill="#ffffff"/>
    <path d="M256 214 L388 214 L388 300" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="388" cy="311" r="12" fill="#ffffff"/>
  </g>
</svg>`
}

async function png(out, { size, radius, scale }) {
  const buf = Buffer.from(svg({ size, radius, scale }))
  await sharp(buf).png().toFile(path.join(pub, out))
  console.log('  ✓', out)
}

await mkdir(pub, { recursive: true })
console.log('Generating icons →', pub)
await png('pwa-192x192.png', { size: 192, radius: 42, scale: 1 })
await png('pwa-512x512.png', { size: 512, radius: 112, scale: 1 })
await png('maskable-512x512.png', { size: 512, radius: 0, scale: 0.72 })
await png('apple-touch-icon.png', { size: 180, radius: 40, scale: 1 })
await writeFile(path.join(pub, 'favicon.svg'), svg({ size: 512, radius: 112, scale: 1 }), 'utf8')
console.log('  ✓ favicon.svg')
console.log('Done.')
