import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1050 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览', exact: true }).click()
  const row = list.locator('tbody tr.el-table__row').filter({ hasText: '待生成预览件' }).first()
  const cells = row.locator('.pattern-location-value')
  assert.equal(await cells.count(), 2)
  for (const label of ['装货港', '卸货港']) {
    const width = await list.getByRole('columnheader', { name: label, exact: true }).evaluate(el => el.getBoundingClientRect().width)
    assert.equal(width, 200)
  }
  for (const cell of await cells.all()) {
    const visual = await cell.evaluate(el => {
      const first = el.querySelector('span'), second = el.querySelector('small')
      return { first: getComputedStyle(first).fontSize, second: getComputedStyle(second).fontSize, color: getComputedStyle(second).color, gap: second.getBoundingClientRect().top - first.getBoundingClientRect().bottom }
    })
    assert.deepEqual(visual, { first: '14px', second: '12px', color: 'rgb(116, 119, 127)', gap: 0 })
    assert.equal(await cell.locator('small').innerText(), '-')
  }
  const bill = row.locator('.pattern-bill-cell .pattern-cell-action')
  await bill.click()
  const detail = page.locator('.bill-detail-preview')
  for (const [label, value] of [['起运地', 'SHANGHAI, CHINA'], ['目的地', 'NEW DELHI, INDIA']]) {
    const combo = detail.getByRole('combobox', { name: label, exact: true })
    await combo.locator('xpath=ancestor::div[contains(@class,"el-select__wrapper")]').click()
    await combo.fill(value)
    await page.getByRole('option', { name: value, exact: true }).click()
  }
  await detail.getByRole('button', { name: '保存草稿', exact: true }).click()
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  assert.deepEqual(await cells.locator('small').allTextContents(), ['SHANGHAI, CHINA', 'NEW DELHI, INDIA'])
  assert.deepEqual(await list.locator('tbody tr.el-table__row').nth(1).locator('.pattern-location-value small').allTextContents(), ['-', '-'])
  await bill.click()
  for (const [label, value] of [['起运地', 'SHANGHAI, CHINA'], ['目的地', 'NEW DELHI, INDIA']]) {
    assert.ok((await detail.getByRole('combobox', { name: label, exact: true }).locator('xpath=ancestor::div[contains(@class,"el-select__wrapper")]').innerText()).includes(value))
  }
  console.log('PASS: location columns, 200px widths, two-line typography, missing values and per-record detail save sync')
} finally { await browser.close() }
