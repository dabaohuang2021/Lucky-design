import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const all = [
  'requirement-review-flow',
  'requirement-locations',
  'bill-long-text-editor',
  'detail-field-source',
  'party-overflow',
  'msk-template',
  'showcase-row-operations',
  'mail-extraction',
  'pattern-keyword-input',
  'pre-review-agent',
  'pre-review-depth',
  'detail-error-shortcut',
  'requirement-review-layer',
  'requirement-priority',
  'requirement-status',
  'requirement-persistence',
  'recent-requirements',
  'multiple-customer-submissions',
  'list-mail-preview-parity',
  'customer-collaboration-guard',
  'requirement-panel-position',
  'list-detail-record',
  'split-bill-conversion',
  'merge-to-split',
  'list-location-columns',
  'list-detail-status',
  'list-fixed-columns',
  'receipt-row-actions',
  'detail-receipt-actions',
  'detail-state-buttons',
  'receipt-supplements',
  'receipt-record-drafts',
  'foundation-guidelines',
  'basic-controls-layout',
  'showcase-all-layout',
  'showcase-centered',
  'showcase-conformance',
  'design-system-acceptance',
  'integration-demo',
]
const suites = {
  'pm-review': ['requirement-review-flow', 'requirement-locations', 'requirement-persistence', 'mail-extraction', 'requirement-panel-position'],
  'bill-submit': ['list-detail-record', 'split-bill-conversion', 'merge-to-split', 'detail-state-buttons', 'detail-error-shortcut', 'pre-review-agent', 'pre-review-depth', 'receipt-record-drafts'],
  'design-system': ['foundation-guidelines', 'basic-controls-layout', 'showcase-conformance', 'design-system-acceptance', 'requirement-panel-position'],
}
const requested = process.argv.slice(2)
const unknown = requested.filter(name => !Object.hasOwn(suites, name) && !all.includes(name))
if (unknown.length) throw new Error('Unknown review suite or test: ' + unknown.join(', '))
const selected = requested.length ? [...new Set(requested.flatMap(name => suites[name] ?? [name]))] : all

const root = fileURLToPath(new URL('../', import.meta.url))
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, open: false } })
try {
  await server.listen()
  const baseUrl = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const test of selected) {
    console.log(`Running ${test}`)
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [`verification/${test}.mjs`], { cwd: root, env: { ...process.env, REVIEW_BASE_URL: baseUrl, LUCKY_BASE_URL: baseUrl }, stdio: 'inherit' })
      child.once('error', reject)
      child.once('exit', code => code === 0 ? resolve() : reject(new Error(`${test} failed (${code})`)))
    })
  }
} finally {
  await server.close()
}
