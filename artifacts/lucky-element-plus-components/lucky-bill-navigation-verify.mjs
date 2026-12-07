import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' })
  const initialInert = await page.locator('[inert]').count()
  const bills = page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible')
  for (let index = 0; index < await bills.count(); index++) {
    const bill = (await bills.nth(index).innerText()).trim()
    await bills.nth(index).click()
    await page.waitForURL('**/#pattern-detail')
    assert.ok((await page.locator('.bill-detail-summary__items').innerText()).includes(bill))
    await page.getByRole('dialog', { name: /详情.*预览/ }).waitFor()
    await page.locator('#pattern-detail').getByRole('button', { name: '返回列表', exact: true }).click()
    await page.waitForURL('**/#patterns')
    await page.locator('#pattern-list.pattern-frame--preview').waitFor()
  }
  await page.locator('#pattern-list .el-pager li').filter({ hasText: /^2$/ }).click()
  for (let index = 0; index < await bills.count(); index++) {
    const bill = (await bills.nth(index).innerText()).trim()
    await bills.nth(index).click()
    await page.getByRole('dialog', { name: /详情.*预览/ }).waitFor()
    assert.ok((await page.locator('.bill-detail-summary__items').innerText()).includes(bill))
    await page.locator('#pattern-detail').getByRole('button', { name: '返回列表', exact: true }).click()
    await page.locator('#pattern-list.pattern-frame--preview').waitFor()
    assert.equal((await page.locator('#pattern-list .el-pager .is-active').innerText()).trim(), '2')
  }
  const bill = (await bills.first().innerText()).trim()
  await bills.first().click()
  await page.waitForURL('**/#pattern-detail')
  const detail = page.getByRole('dialog', { name: /详情.*预览/ })
  await detail.waitFor()
  assert.ok((await detail.locator('.bill-detail-summary__items').innerText()).includes(bill))
  assert.equal(await page.locator('#pattern-list.pattern-frame--preview').count(), 0)
  await page.screenshot({ path: 'output/playwright/bill-to-detail-navigation.png' })
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  await page.waitForURL('**/#patterns')
  await page.locator('#pattern-list.pattern-frame--preview').waitFor()
  assert.equal(await page.locator('body.pattern-preview-open').count(), 1)
  await page.getByRole('button', { name: '关闭预览', exact: true }).click()
  assert.equal(await page.locator('[inert]').count(), initialInert)
  assert.equal(await page.locator('body.pattern-preview-open').count(), 0)
  assert.deepEqual(errors, [])
  console.log('PASS: bill navigation, selected number, return and fullscreen cleanup')
} finally { await browser.close() }
