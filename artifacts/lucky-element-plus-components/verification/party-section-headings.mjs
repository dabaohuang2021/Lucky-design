import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1315 } })
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:4175/#patterns', { waitUntil: 'networkidle' })
  await page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first().click()
  const detail = page.locator('.bill-detail-preview')
  const parties = detail.locator('.bill-party-field')
  assert.deepEqual(await parties.locator('.bill-party-field__heading').allTextContents(), ['发货人', '收货人', '通知方'])
  for (const label of ['发货人', '收货人', '通知方']) {
    const field = parties.filter({ has: page.locator('.bill-party-field__heading', { hasText: label }) })
    assert.equal((await field.getByRole('button', { name: `查看${label}来源`, exact: true }).innerText()).trim(), '详细信息')
    assert.equal(await field.getByRole('textbox', { name: label, exact: true }).count(), 1)
  }
  await detail.getByRole('button', { name: '添加第二通知人', exact: true }).click()
  const added = parties.filter({ has: page.locator('.bill-party-field__heading', { hasText: '第二通知人' }) })
  await added.getByRole('button', { name: '删除第二通知人', exact: true }).click()
  assert.equal(await added.count(), 0)
  console.log('PASS: party headings, detail field labels and optional-party deletion')
} finally { await browser.close() }
