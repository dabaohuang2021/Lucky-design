import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1592, height: 1315 } })
  await page.goto('http://127.0.0.1:4174/#forms', { waitUntil: 'networkidle' })
  const input = page.locator('#component-editable-table td input').first()
  await input.focus()
  const field = page.locator('#component-editable-table td .lucky-table-field').first()
  const border = await field.evaluate(el => {
    const style = getComputedStyle(el, '::after')
    return { colors: [style.borderLeftColor, style.borderRightColor, style.borderTopColor, style.borderBottomColor], width: style.borderLeftWidth, events: style.pointerEvents, z: style.zIndex }
  })
  assert.deepEqual(border.colors, Array(4).fill('rgb(255, 87, 51)'))
  assert.equal(border.width, '1px')
  assert.equal(border.events, 'none')
  assert.ok(Number(border.z) > 3)
  await input.fill('有效名称')
  await page.waitForTimeout(100)
  assert.equal(await field.getAttribute('aria-invalid'), 'false')
  console.log('PASS: four-sided danger Primary border above table edge, preserved on focus and cleared after correction')
} finally { await browser.close() }
