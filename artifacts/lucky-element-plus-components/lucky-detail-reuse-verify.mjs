import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const source = await readFile('src/pages/bill-detail/BillContainerPreview.vue', 'utf8')
assert.doesNotMatch(source, /<table[\s>]|<button[\s>]|<span class="is-invalid"/, 'Use Lucky components for tables, buttons, and inputs')
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto('http://127.0.0.1:4174/#pattern-detail', { waitUntil: 'networkidle' })
  const detail = page.locator('#pattern-detail')
  assert.equal(await detail.locator('.bill-container-table > .el-table__inner-wrapper > .el-table__body-wrapper .el-table__body').first().locator(':scope > tbody > .el-table__row').count(), 3)
  assert.equal(await detail.locator('.bill-cargo-table.el-table:visible').count(), 2)
  assert.equal(await detail.getByRole('textbox', { name: 'HS CODE', exact: true }).count(), 2)
  assert.equal(await detail.locator('.bill-detail-file-info .el-form-item.is-error').count(), 4)
  assert.equal(await detail.locator('.bill-detail-fields .el-form-item__error:not(.bill-party-field .el-form-item__error)').count(), 7)
  assert.equal(await detail.getByRole('checkbox', { name: '单箱重量', exact: true }).isChecked(), false)
  for (const width of [1440, 1200, 900]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  console.log('PASS: Lucky tables, buttons, inputs, form errors, checkbox values, and page overflow')
} finally {
  await browser.close()
}
