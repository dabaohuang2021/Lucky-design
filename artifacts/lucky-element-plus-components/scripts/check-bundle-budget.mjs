import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const initialFiles = [...html.matchAll(/(?:src|href)="\/([^"]+\.(?:js|css))"/g)].map(match => match[1])
const assets = readdirSync(resolve(dist, 'assets'))

let initialJs = 0
let initialCss = 0
let initialFonts = 0
for (const file of initialFiles) {
  const bytes = readFileSync(resolve(dist, file))
  const gzip = gzipSync(bytes).length
  if (file.endsWith('.js')) initialJs += gzip
  else initialCss += gzip
}

const fontRefs = new Set()
for (const file of initialFiles.filter(file => file.endsWith('.css'))) {
  const css = readFileSync(resolve(dist, file), 'utf8')
  for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
    const value = match[1].replace(/["']/g, '')
    if (!/\.(?:woff2?|ttf|otf)$/.test(value)) continue
    const path = value.startsWith('/') ? value.slice(1) : `assets/${value.replace(/^\.\//, '')}`
    fontRefs.add(path)
  }
}
const woff2Fonts = [...fontRefs].filter(file => file.endsWith('.woff2'))
const initialFontFiles = woff2Fonts.length ? woff2Fonts : [...fontRefs]
for (const file of initialFontFiles) initialFonts += gzipSync(readFileSync(resolve(dist, file))).length

const total = initialJs + initialCss + initialFonts
assert.ok(initialJs <= 320_000, `initial JavaScript budget exceeded: ${(initialJs / 1000).toFixed(1)} kB gzip`)
assert.ok(initialCss <= 80_000, `initial CSS budget exceeded: ${(initialCss / 1000).toFixed(1)} kB gzip`)
assert.ok(initialFonts <= 30_000, `initial font budget exceeded: ${(initialFonts / 1000).toFixed(1)} kB gzip`)
assert.ok(total <= 420_000, `initial transfer budget exceeded: ${(total / 1000).toFixed(1)} kB gzip`)
assert.ok(!initialFiles.some(file => /BillDetailPattern-/.test(file)), 'detail pattern must stay outside the initial document preload')
assert.ok(!assets.some(file => /^barlow-(latin-ext|vietnamese)/.test(file)), 'only the required Barlow Latin subset should be emitted')
assert.ok(assets.some(file => /^BillDetailPattern-.*\.js$/.test(file)), 'detail pattern should have a lazy chunk')
assert.ok(assets.some(file => /^PatternPdfPreview-.*\.js$/.test(file)), 'PDF preview should remain lazy')
assert.ok(assets.some(file => /^pdf\.worker\.min-.*\.mjs$/.test(file)), 'PDF worker should remain a separate lazy asset')

console.log(JSON.stringify({
  initialJavaScriptKbGzip: Number((initialJs / 1000).toFixed(1)),
  initialCssKbGzip: Number((initialCss / 1000).toFixed(1)),
  initialFontKbGzip: Number((initialFonts / 1000).toFixed(1)),
  initialTransferKbGzip: Number((total / 1000).toFixed(1)),
  initialFiles,
  initialFonts: initialFontFiles,
}, null, 2))
console.log('PASS: initial transfer budget, lazy detail/PDF chunks and Latin-only Barlow subset')
