import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1315 } })
  await page.goto('http://127.0.0.1:4175/#patterns', { waitUntil: 'networkidle' })
  await page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first().click()
  const table = page.locator('.bill-detail-preview .bill-container-preview')
  const results = []
  async function toggle(name) {
    const button = table.getByRole('button', { name, exact: true })
    const duration = await button.evaluate(async el => {
      const start = performance.now()
      el.click()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return Math.round(performance.now() - start)
    })
    results.push({ action: name, milliseconds: duration })
  }
  const initialMounted = await table.locator('.bill-cargo-table').count()
  await table.locator('.bill-cargo-table:visible').first().evaluate(el => { el.dataset.expansionIdentity = 'original' })
  await toggle('收起第1箱货物明细')
  const retained = await table.locator('[data-expansion-identity="original"]').count()
  await toggle('展开第1箱货物明细')
  await toggle('展开第3箱货物明细')
  await toggle('收起全部货物明细')
  await toggle('展开全部货物明细')
  await table.getByRole('button', { name: '批量集装箱', exact: true }).first().click()
  const popover = page.locator('.bill-container-operation:visible')
  await popover.getByRole('spinbutton', { name: '复制数量' }).fill('9')
  await popover.getByRole('spinbutton', { name: '复制数量' }).press('Enter')
  await toggle('收起全部货物明细')
  await toggle('展开全部货物明细')
  console.log(JSON.stringify({ initialMounted, retained, results }, null, 2))
  if (!process.env.MEASURE_ONLY) {
    assert.equal(retained, 1, 'Collapse retains the already mounted cargo table')
    assert.equal(await table.locator('[data-expansion-identity="original"]').count(), 1, 'Repeated expansion reuses the same DOM')
    assert.equal(await table.locator('.bill-cargo-table:visible').count(), 12)
  }
} finally {
  await browser.close()
}
