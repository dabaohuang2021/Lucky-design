import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#foundation`, { waitUntil: 'networkidle' })
  const foundation = page.locator('#foundation')
  for (const id of ['foundation-radius', 'foundation-spacing', 'foundation-grid', 'foundation-shadow', 'foundation-states']) {
    await foundation.locator(`#${id}`).waitFor()
    assert.ok((await foundation.locator(`#${id}`).innerText()).includes('使用'))
  }
  assert.equal(await foundation.locator('.type-scale-row small').count(), 13)
  const samples = foundation.locator('[data-foundation-token]')
  assert.ok(await samples.count() >= 10)
  assert.deepEqual(await samples.evaluateAll(nodes => nodes.filter(node => !getComputedStyle(node).getPropertyValue(node.dataset.foundationToken).trim()).map(node => node.dataset.foundationToken)), [])
  assert.deepEqual(await foundation.locator('.foundation-radius-example').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).borderRadius !== getComputedStyle(node).getPropertyValue(node.dataset.foundationToken).trim()).map(node => node.dataset.foundationToken)), [])
  assert.deepEqual(await page.evaluate(async () => {
    const { tokenSearchEntries } = await import('/src/spec-data.ts')
    return ['radius.medium', 'space.8', 'layout.page.min-width', 'effect.shadow.popover'].map(id => tokenSearchEntries.find(entry => entry.meta.split(' · ')[0] === id)?.target)
  }), ['foundation-radius', 'foundation-spacing', 'foundation-grid', 'foundation-shadow'])
  assert.match(await foundation.innerText(), /1280.*1920/s)
  assert.match(await foundation.innerText(), /图标.*8px/s)
  for (const width of [1280, 1440, 1920, 2560, 3440]) {
    await page.setViewportSize({ width, height: 1100 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${width}`)
    assert.deepEqual(await foundation.locator('.foundation-rule-table').evaluateAll(tables => tables.filter(table => table.scrollWidth > table.clientWidth + 1).map(table => table.closest('article').id)), [])
  }
  await page.setViewportSize({ width: 1440, height: 1100 })
  await foundation.locator('#foundation-radius').scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'output/playwright/foundation-usage.png' })
  assert.deepEqual(errors, [])
  console.log('PASS: foundation use cases, typography roles, token references and 1280–3440 desktop layouts')
} finally { await browser.close() }
