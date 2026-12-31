import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1760, height: 1100 } })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  page.setDefaultTimeout(8000)

  // Baseline detail preview: validation errors exist without the pre-review error bubble.
  await page.goto(base + '/#pattern-detail')
  const section = page.locator('#pattern-detail')
  await section.getByRole('button', { name: '预览详情', exact: true }).click()
  const detail = section.locator('.bill-detail-preview')
  await detail.waitFor()
  assert.equal(await detail.locator('.bill-detail-error-count').count(), 0, 'baseline does not render the demo error bubble')

  const highlight = detail.locator('.review-location-highlight')
  const litField = name => page.waitForFunction(expected => {
    const element = document.querySelector('.review-location-highlight')
    if (!element || document.activeElement !== element) return false
    const labelled = element.getAttribute('aria-label') || element.querySelector('[aria-label]')?.getAttribute('aria-label')
    const title = element.querySelector('.el-form-item__label')?.textContent
    return (labelled ?? title ?? '').replace(/\s+/g, ' ').includes(expected)
  }, name)
  const clearHighlight = () => page.waitForFunction(() => !document.querySelector('.review-location-highlight'), null, { timeout: 6000 })

  // Choosing a radio leaves focus on the native input; the shortcut still works there.
  const radio = detail.locator('label.el-radio').filter({ hasText: '否' }).first()
  await radio.click()
  assert.equal(await page.evaluate(() => (document.activeElement instanceof HTMLInputElement) && document.activeElement.type), 'radio')
  await page.keyboard.press(']')
  await litField('发货人')

  await page.keyboard.press(']')
  await litField('收货人')
  await page.keyboard.press('[')
  await litField('发货人')
  await page.evaluate(() => { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: '】', bubbles: true, cancelable: true })) })
  await litField('收货人')
  await page.evaluate(() => { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: '【', bubbles: true, cancelable: true })) })
  await litField('发货人')

  // A select that is open keeps receiving text; once an option is picked it is collapsed, so the shortcut works again.
  await clearHighlight()
  const origin = detail.getByRole('combobox', { name: '起运地' })
  await origin.click()
  await page.keyboard.press(']')
  assert.equal(await origin.inputValue(), ']', 'an open select keeps the bracket as filter text')
  assert.equal(await highlight.count(), 0)
  await page.keyboard.press('Escape')
  await origin.fill('')
  await origin.click()
  await page.getByRole('option').first().click()
  assert.equal(await page.evaluate(() => {
    const active = document.activeElement
    return active instanceof HTMLInputElement && active.getAttribute('role') === 'combobox' && active.getAttribute('aria-expanded') === 'false' && active.value === ''
  }), true, 'select collapses on the focused input after picking an option')
  await page.keyboard.press(']')
  await litField('收货人')

  // Typing brackets in a text field stays text entry.
  await clearHighlight()
  const shipper = detail.getByRole('textbox', { name: '发货人', exact: true })
  const before = await shipper.inputValue()
  await shipper.click()
  await page.keyboard.press(']')
  const after = await shipper.inputValue()
  assert.equal(after.length, before.length + 1, 'typing ] in a text field inserts the character')
  assert.ok(after.includes(']'))
  assert.equal(await highlight.count(), 0, 'text field input is not intercepted')

  // The AI quality dialog lists issues, advertises the shortcut, and allows stepping from inside it.
  await detail.getByRole('button', { name: 'AI 质检', exact: true }).click()
  const qualityDialog = page.getByRole('dialog', { name: 'AI 质检', exact: true })
  await qualityDialog.waitFor()
  assert.ok(await qualityDialog.locator('li').count() > 0)
  assert.ok(await qualityDialog.getByText(/\[ \/ \] 或 【 \/ 】切换错误/).count() > 0)
  await page.keyboard.press(']')
  await highlight.waitFor()
  await qualityDialog.waitFor({ state: 'hidden' })

  // Demo detail keeps the same shortcut and error bubble.
  await page.goto(base + '/?review=pre-review-agent&record=row-15#pattern-detail')
  const demo = page.locator('.bill-detail-preview')
  await demo.getByRole('button', { name: 'AI 质检', exact: true }).waitFor()
  assert.equal(await demo.locator('.bill-detail-error-count').count(), 1)
  await page.keyboard.press(']')
  await demo.locator('.review-location-highlight:focus').waitFor()

  assert.deepEqual(pageErrors, [])
  console.log('PASS: detail error shortcut works in baseline and demo previews, after radios and picks, text inputs untouched')
} finally {
  await browser.close()
}
