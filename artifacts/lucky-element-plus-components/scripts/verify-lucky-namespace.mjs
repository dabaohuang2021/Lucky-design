import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const previousNamespace = new RegExp(['agent', 'os'].join(''), 'i')
const previousComponent = /\bAg[A-Z]\w*/
const skipped = new Set(['node_modules', 'dist', 'output', '.playwright-cli', '.DS_Store'])
const failures = []
function check(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue
    const file = path.join(directory, entry.name)
    if (previousNamespace.test(entry.name)) failures.push(`Old filename: ${file}`)
    if (entry.isDirectory()) { check(file); continue }
    if (!/\.(vue|ts|mjs|css|scss|html|md|json)$/.test(entry.name)) continue
    const text = fs.readFileSync(file, 'utf8')
    if (previousNamespace.test(text)) failures.push(`Old namespace: ${file}`)
    if (entry.name !== 'package-lock.json' && previousComponent.test(text)) failures.push(`Old component prefix: ${file}`)
  }
}
check(fileURLToPath(new URL('..', import.meta.url)))
check(fileURLToPath(new URL('../../lucky-homepage', import.meta.url)))
assert.deepEqual(failures, [])
console.log('Lucky component, type, CSS, document and filename namespaces: passed')
