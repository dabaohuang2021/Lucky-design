import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1315 } })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.copiedBill = value } } })
  })
  await page.goto('http://127.0.0.1:4175/#patterns', { waitUntil: 'networkidle' })
  const link = page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first()
  const bill = (await link.innerText()).trim()
  await link.click()
  const button = page.locator('.bill-detail-preview').getByRole('button', { name: '复制提单号', exact: true })
  await button.click()
  await page.locator('.el-message--success').filter({ hasText: '提单号已复制' }).waitFor()
  assert.equal(await page.evaluate(() => window.copiedBill), bill)
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('denied') } })
  await button.click()
  await page.locator('.el-message--error').filter({ hasText: '复制失败，请重试' }).waitFor()
  console.log('PASS: copy writes current bill, success feedback and failure feedback')
} finally { await browser.close() }
