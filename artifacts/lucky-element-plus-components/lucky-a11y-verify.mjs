import { chromium } from 'playwright'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const axePath = require.resolve('axe-core/axe.min.js')
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 } })
const errors = []

const expect = (condition, message) => {
  if (!condition) errors.push(message)
}

const scan = async (label) => {
  await page.addScriptTag({ path: axePath })
  const results = await page.evaluate(async () =>
    window.axe.run(document, {
      rules: {
        'color-contrast': { enabled: false },
      },
    }),
  )
  for (const violation of results.violations) {
    errors.push(`${label}: ${violation.id} (${violation.impact}) · ${violation.nodes.length} nodes · ${violation.help}`)
  }
}

await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' })
await scan('desktop')

await page.keyboard.press('Control+K')
await page.waitForTimeout(180)
await scan('search')
await page.keyboard.press('Escape')

await page.getByRole('button', { name: '打开配置弹窗' }).click()
await page.waitForTimeout(220)
await scan('dialog')
await page.keyboard.press('Escape')

await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(220)
await scan('mobile')

await browser.close()

expect(errors.length === 0, `Axe violations:\n${errors.join('\n')}`)
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log(
  'A11y verification passed: non-color rules pass in desktop, search, dialog and mobile; contrast exceptions are registered in EX-012.',
)
