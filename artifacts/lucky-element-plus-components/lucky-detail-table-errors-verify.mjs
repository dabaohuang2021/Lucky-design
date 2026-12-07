import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1791, height: 1315 } })
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto('http://127.0.0.1:4174/#pattern-detail', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '预览详情', exact: true }).click()
  const detail = page.locator('.bill-detail-preview')
  const port = detail.getByRole('combobox', { name: '起运地', exact: true })
  await port.scrollIntoViewIfNeeded()
  const alignment = await port.evaluate(el => {
    const item = el.closest('.el-form-item')
    const label = item.querySelector('.el-form-item__label').getBoundingClientRect()
    const control = item.querySelector('.el-select__wrapper').getBoundingClientRect()
    return Math.abs(label.top + label.height / 2 - control.top - control.height / 2)
  })
  assert.ok(alignment < 1, `Label/control centers differ by ${alignment}px`)
  const errorColor = 'rgb(255, 87, 51)'
  const portItem = port.locator('xpath=ancestor::*[contains(@class,"el-form-item")][1]')
  assert.equal(await portItem.locator('.el-form-item__error').evaluate(el => getComputedStyle(el).color), errorColor)
  assert.ok((await portItem.locator('.el-select__wrapper').evaluate(el => getComputedStyle(el).boxShadow)).includes(errorColor))
  const hs = detail.getByRole('textbox', { name: 'HS CODE', exact: true }).first()
  await hs.scrollIntoViewIfNeeded()
  assert.equal(await detail.locator('.bill-container-preview .el-form-item__error').count(), 0)
  const hsField = hs.locator('xpath=ancestor::*[contains(@class,"lucky-table-field")]')
  assert.match(await hsField.getAttribute('class'), /is-error/)
  assert.ok((await hsField.evaluate(el => getComputedStyle(el).boxShadow)).includes(errorColor))
  await hsField.hover()
  await page.getByRole('tooltip', { name: 'HS CODE不能为空', exact: true }).waitFor()
  await hs.fill('123456')
  assert.doesNotMatch(await hsField.getAttribute('class'), /is-error/)
  const box = detail.getByRole('combobox', { name: '箱型', exact: true }).first()
  const boxField = box.locator('xpath=ancestor::*[contains(@class,"lucky-table-field")]')
  await boxField.hover()
  await page.getByRole('tooltip', { name: '箱型不能为空', exact: true }).waitFor()
  await boxField.locator(".el-select__wrapper").click()
  await page.getByRole('option', { name: '40HQ', exact: true }).click()
  assert.doesNotMatch(await boxField.getAttribute('class'), /is-error/)
  for (const selector of ['.bill-container-table', '.bill-cargo-table']) {
    assert.equal(await detail.locator(`${selector} .el-table__body td:not(.el-table__expanded-cell)`).first().evaluate(el => getComputedStyle(el).borderRightWidth), '1px')
  }
  await page.screenshot({ path: 'output/playwright/detail-table-error-borders.png' })
  assert.deepEqual(errors, [])
  console.log('PASS: label alignment, outer/inner grid borders, hover errors and clear on edit')
} finally { await browser.close() }
