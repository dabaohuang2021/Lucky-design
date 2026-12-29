import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, open: false } })
try {
  await server.listen()
  const baseUrl = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const test of [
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
  ]) {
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
